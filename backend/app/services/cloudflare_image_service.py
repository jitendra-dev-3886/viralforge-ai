import base64
import os
import requests

from io import BytesIO
from PIL import Image, ImageOps

from app.services.user_ai_settings import credentials_for
from app.core.visual_style import get_style


class CloudflareImageService:
    """Generate and safely validate scene-specific images using Workers AI."""

    # Try several Workers AI image models in order; fall through to the next
    # when one is rate-limited, returns an undersized image, or errors out.
    MODELS = [
        "@cf/black-forest-labs/flux-2-klein-4b",
        "@cf/black-forest-labs/flux-1-schnell",
        "@cf/stabilityai/stable-diffusion-xl-base-1.0",
    ]
    MAX_IMAGE_BYTES = 25 * 1024 * 1024
    MIN_DIMENSION = 1024

    @staticmethod
    def _dimensions(orientation):
        if orientation == "portrait":
            return 1080, 1920
        if orientation == "landscape":
            return 1920, 1080
        return 1080, 1080

    @staticmethod
    def _build_prompt(scene):
        # Preserve the agreed priority for scene-specific visual instructions.
        subject = (
            scene.image_prompt
            or scene.keyword
            or scene.video_prompt
            or ""
        )

        if isinstance(subject, (list, tuple)):
            subject = " ".join(str(item) for item in subject)

        subject = str(subject).strip()
        if not subject:
            raise ValueError("Scene has no usable visual prompt.")

        content = getattr(scene, "content", None)
        config = getattr(content, "generation_config", None) or {}

        style_id = config.get("visual_style") or config.get("style")
        style = get_style(style_id)
        style_description = (
            f'{style.get("name", "")}: {style.get("description", "")}'
            if style else ""
        )

        visual_plan = config.get("visual_plan") or []
        scene_index = max(0, int(scene.scene_number or 1) - 1)
        plan = (
            str(visual_plan[scene_index]).strip()
            if isinstance(visual_plan, list) and scene_index < len(visual_plan)
            else ""
        )

        parts = [
            "Create one high-quality, photorealistic or appropriately "
            "illustrated visual for this exact scene.",
            f"Scene subject and visual prompt: {subject}.",
        ]

        if plan and plan.casefold() != subject.casefold():
            parts.append(f"Scene visual direction: {plan}.")

        if style_description:
            parts.append(f"Art direction: {style_description}.")

        parts.extend([
            "Make the main subject clear and visually relevant.",
            "Use a distinct composition suitable for this scene.",
            "Do not add captions, words, logos, watermarks or typography.",
            "Do not use generic niche imagery unrelated to the scene.",
            "Create a finished image, not a poster or a text layout.",
        ])

        return " ".join(parts)

    @classmethod
    def generate(cls, db, scene, save_path, orientation="square"):
        credentials = credentials_for(
            db,
            scene.user_id,
            requested=["cloudflare"],
        )["cloudflare"]

        account_id = credentials.get("account_id")
        api_key = credentials.get("api_key")

        if not account_id or not api_key:
            raise ValueError("Cloudflare image credentials are incomplete.")

        width, height = cls._dimensions(orientation)
        prompt = cls._build_prompt(scene)

        last_error = None

        # Respect the user's configured Cloudflare model order, then use the
        # known Workers AI image models as additional fallbacks. Some models
        # return smaller images despite accepting width/height, so validate the
        # result after resizing it to the requested scene dimensions.
        configured_models = [credentials.get("model"), *(credentials.get("fallback_models") or [])]
        models = list(dict.fromkeys(model for model in [*configured_models, *cls.MODELS] if model))

        for model in models:
            url = (
                "https://api.cloudflare.com/client/v4/accounts/"
                f"{account_id}/ai/run/{model}"
            )

            try:
                if "flux-2" in model:
                    response = requests.post(
                        url,
                        headers={"Authorization": f"Bearer {api_key}"},
                        files={
                            "prompt": (None, prompt),
                            "width": (None, str(width)),
                            "height": (None, str(height)),
                        },
                        timeout=(15, 180),
                    )
                else:
                    json_body = {"prompt": prompt}
                    if "stable-diffusion" in model:
                        json_body["width"] = width
                        json_body["height"] = height
                    response = requests.post(
                        url,
                        headers={"Authorization": f"Bearer {api_key}"},
                        json=json_body,
                        timeout=(15, 180),
                    )
                response.raise_for_status()

                payload = response.json()
                result = payload.get("result") or {}
                encoded_image = result.get("image") or payload.get("image")

                if not encoded_image:
                    raise ValueError(f"{model} returned no generated image.")

                image_bytes = base64.b64decode(encoded_image, validate=True)

                if not image_bytes or len(image_bytes) > cls.MAX_IMAGE_BYTES:
                    raise ValueError(
                        f"{model} returned an empty or oversized image."
                    )

                # Refuse to overwrite an existing file.
                if os.path.exists(save_path):
                    raise FileExistsError(
                        "Target image already exists; refusing to overwrite it."
                    )

                folder = os.path.dirname(os.path.abspath(save_path))
                os.makedirs(folder, exist_ok=True)

                partial_path = save_path + ".part"

                try:
                    # Verify the image before writing the final file.
                    with Image.open(BytesIO(image_bytes)) as check:
                        check.verify()

                    with Image.open(BytesIO(image_bytes)) as source:
                        image = ImageOps.exif_transpose(source).convert("RGB")
                        actual_width, actual_height = image.size

                        if orientation == "portrait" and actual_height <= actual_width:
                            raise ValueError(
                                f"{model} generated the wrong orientation."
                            )

                        if orientation == "landscape" and actual_width <= actual_height:
                            raise ValueError(
                                f"{model} generated the wrong orientation."
                            )

                        if orientation == "square" and abs(
                            actual_width - actual_height
                        ) > max(actual_width, actual_height) * 0.10:
                            raise ValueError(
                                f"{model} generated a non-square image."
                            )

                        # Workers AI may return 768px images even when asked for
                        # 1080px. Upscale those valid images so scene rendering
                        # can continue with the requested output dimensions.
                        if actual_width < width or actual_height < height:
                            image = ImageOps.fit(
                                image,
                                (width, height),
                                method=Image.Resampling.LANCZOS,
                            )
                            actual_width, actual_height = image.size

                        image.save(
                            partial_path, format="JPEG", quality=92, optimize=True
                        )

                    file_size = os.path.getsize(partial_path)

                    if file_size > cls.MAX_IMAGE_BYTES:
                        raise ValueError(
                            f"{model} produced an image exceeding "
                            "the 25 MB limit."
                        )

                    # Atomic final placement: incomplete files never become final assets.
                    if os.path.exists(save_path):
                        raise FileExistsError(
                            "Target image appeared during generation."
                        )

                    os.replace(partial_path, save_path)

                    # Expose the saved image through the backend's static /storage mount
                    # so the frontend can display the generated image immediately.
                    project_id = getattr(scene, "project_id", None)
                    file_url = (
                        f"/storage/projects/{project_id}/images/"
                        f"{os.path.basename(save_path)}"
                        if project_id
                        else ""
                    )

                    return {
                        "provider": f"Cloudflare Workers AI ({model})",
                        "title": scene.image_prompt or scene.keyword or "Generated scene image",
                        "file_url": file_url,
                        "file_path": save_path,
                        "file_size": os.path.getsize(save_path),
                        "width": actual_width,
                        "height": actual_height,
                        "duration": 0,
                        "mime_type": "image/jpeg",
                        "extension": ".jpg",
                    }

                finally:
                    if os.path.exists(partial_path):
                        os.remove(partial_path)

            except (ValueError, FileExistsError) as exc:
                # Model produced an image but it was rejected — try the next model.
                last_error = str(exc)
                continue
            except requests.HTTPError as exc:
                status = exc.response.status_code if exc.response is not None else None
                if status in (401, 403):
                    raise ValueError("Cloudflare image credentials are invalid.")
                if status == 429:
                    # Rate-limited on this model — try the next one.
                    last_error = f"{model}: rate limited (HTTP 429)"
                    continue
                last_error = f"{model}: request failed (HTTP {status})"
                continue
            except Exception as exc:
                last_error = f"{model}: {str(exc)[:200]}"
                continue

        # All models exhausted — raise the last error so the caller can report it.
        raise ValueError(last_error or "All Cloudflare image models failed.")
