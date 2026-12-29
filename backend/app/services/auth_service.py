from datetime import datetime, timedelta
from email.message import EmailMessage
import logging
import os
import smtplib
from secrets import token_urlsafe
from app.core.admin_access import is_owner_email, sync_owner_access

logger = logging.getLogger(__name__)

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import RegisterRequest, LoginRequest
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)


class AuthService:

    # ============================================
    # Register
    # ============================================

    @staticmethod
    def register(db: Session, request: RegisterRequest):

        print("========== REGISTER ==========")
        print("STEP 1")

        existing_user = (
            db.query(User)
            .filter(User.email == request.email)
            .first()
        )

        print("STEP 2")

        if existing_user:
            return {
                "success": False,
                "message": "Email already registered."
            }

        user = User(
            name=request.name,
            email=request.email,
            hashed_password=hash_password(request.password),
            is_super_admin=is_owner_email(request.email),
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return {
            "success": True,
            "message": "Registration successful.",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "is_active": user.is_active,
                "is_verified": user.is_verified,
                "is_super_admin": user.is_super_admin,
            }
        }

    # ============================================
    # Login
    # ============================================

    @staticmethod
    def login(db: Session, request: LoginRequest):

        user = (
            db.query(User)
            .filter(User.email == request.email)
            .first()
        )

        if not user:
            return {
                "success": False,
                "message": "Invalid email or password."
            }

        if not user.hashed_password or not user.hashed_password.startswith("$2") or not verify_password(
            request.password,
            user.hashed_password,
        ):
            return {
                "success": False,
                "message": "Invalid email or password."
            }

        if not user.is_active:
            return {
                "success": False,
                "message": "Account disabled."
            }

        sync_owner_access(db, user)

        access_token = create_access_token(
            {
                "user_id": user.id,
                "email": user.email,
            }
        )

        return {
            "success": True,
            "message": "Login successful.",
            "token": access_token,
            "access_token": access_token,
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "is_active": user.is_active,
                "is_verified": user.is_verified,
                "is_super_admin": user.is_super_admin,
            }
        }

    # ============================================
    # Logout
    # ============================================

    @staticmethod
    def logout():

        return {
            "success": True,
            "message": "Logout successful."
        }

    # ============================================
    # Forgot Password
    # ============================================

    @staticmethod
    def forgot_password(db: Session, email: str):

        user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        if user:

            token = token_urlsafe(32)

            user.reset_token = token
            user.reset_token_expiry = (
                datetime.utcnow() + timedelta(hours=1)
            )

            db.commit()

            raw_frontend_url = os.getenv("PUBLIC_FRONTEND_URL") or os.getenv("FRONTEND_URL", "https://viralflow.click")
            frontend_url = (
                "https://viralflow.click"
                if "localhost" in raw_frontend_url or "127.0.0.1" in raw_frontend_url
                else raw_frontend_url
            ).rstrip("/")
            reset_link = f"{frontend_url}/reset-password?token={token}"
            smtp_user = os.getenv("SMTP_USER", "").strip()
            smtp_password = os.getenv("SMTP_PASSWORD", "").replace(" ", "").strip()
            smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
            smtp_port = int(os.getenv("SMTP_PORT", "465"))
            smtp_from = os.getenv("SMTP_FROM", smtp_user).strip()

            if smtp_user and smtp_password:
                try:
                    msg = EmailMessage()
                    msg["Subject"] = "Reset your ViralFlow password"
                    msg["From"] = f"ViralFlow <{smtp_from}>"
                    msg["To"] = email
                    recipient_name = user.name or "there"
                    msg.set_content(
                        f"Hi {recipient_name},\n\n"
                        f"Click the link below to reset your ViralFlow password (expires in 1 hour):\n"
                        f"{reset_link}\n\n"
                        f"If you did not request this, you can safely ignore this email."
                    )
                    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your ViralFlow password</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#ffffff;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#10162a;border:1px solid #1e2942;border-radius:16px;overflow:hidden;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height:4px;background-color:#8057ff;background-image:linear-gradient(90deg,#8057ff 0%,#27d9e8 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Header -->
          <tr>
            <td style="padding:32px 36px 8px;text-align:center;">
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto;">
                <tr>
                  <td style="width:34px;height:34px;border-radius:10px;background-color:#8057ff;background-image:linear-gradient(135deg,#8057ff 0%,#27d9e8 100%);text-align:center;vertical-align:middle;font-size:16px;font-weight:700;color:#ffffff;">
                    &#10022;
                  </td>
                  <td style="padding-left:10px;font-size:21px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;vertical-align:middle;">
                    Viral<span style="color:#27d9e8;">Flow</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:20px 36px 32px;text-align:center;">
              <h1 style="margin:0 0 10px;font-size:22px;font-weight:700;color:#ffffff;">
                Reset your password
              </h1>
              <p style="margin:0 0 26px;font-size:14px;line-height:1.65;color:#9aa7bd;">
                Hi <strong style="color:#ffffff;">{recipient_name}</strong>, we received a request to reset your ViralFlow password. Click the button below to choose a new one.
              </p>
              <!-- CTA Button -->
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="margin:0 auto 26px;border:0;">
                <tr>
                  <td align="center" bgcolor="#7c3aed" style="border:0;border-radius:10px;background-color:#7c3aed;background-image:linear-gradient(90deg,#8057ff 0%,#27d9e8 100%);">
                    <a href="{reset_link}" target="_blank" style="display:inline-block;padding:13px 34px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border:0;outline:none;border-radius:10px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              <!-- Security Callout -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1020;border:1px solid #1e2942;border-radius:10px;">
                <tr>
                  <td style="padding:12px 16px;font-size:12px;line-height:1.6;color:#9aa7bd;text-align:left;">
                    <strong style="color:#27d9e8;">Note:</strong> This link expires in <strong style="color:#f8fafc;">1 hour</strong>. If you didn&apos;t request a reset, you can safely ignore this email.
                  </td>
                </tr>
              </table>
              <!-- Fallback Link -->
              <p style="margin:20px 0 0;font-size:11px;line-height:1.6;color:#64748b;word-break:break-all;">
                If the button doesn&apos;t work, copy and paste this link:<br />
                <a href="{reset_link}" style="color:#27d9e8;text-decoration:underline;">{reset_link}</a>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 36px;background-color:#0b1020;border-top:1px solid #1e2942;text-align:center;font-size:11px;line-height:1.6;color:#64748b;">
              &copy; ViralFlow &middot; AI Content Creation Studio<br />
              <a href="{frontend_url}" style="color:#9aa7bd;text-decoration:none;">{frontend_url}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""
                    msg.add_alternative(html_body, subtype="html")
                    if smtp_port == 465:
                        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10) as server:
                            server.login(smtp_user, smtp_password)
                            server.send_message(msg)
                    else:
                        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                            server.starttls()
                            server.login(smtp_user, smtp_password)
                            server.send_message(msg)
                except Exception as exc:
                    logger.warning("Failed to send password reset email: %s", type(exc).__name__)
            else:
                logger.warning("SMTP_USER or SMTP_PASSWORD not configured; password reset email not sent.")

        return {
            "success": True,
            "message": "If the email exists, a reset link has been sent."
        }

    # ============================================
    # Reset Password
    # ============================================

    @staticmethod
    def reset_password(
        db: Session,
        token: str,
        new_password: str,
    ):

        user = (
            db.query(User)
            .filter(User.reset_token == token)
            .first()
        )

        if not user:
            return {
                "success": False,
                "message": "Invalid reset token."
            }

        if (
            user.reset_token_expiry is None
            or user.reset_token_expiry < datetime.utcnow()
        ):
            return {
                "success": False,
                "message": "Reset token expired."
            }

        user.hashed_password = hash_password(new_password)

        user.reset_token = None
        user.reset_token_expiry = None

        db.commit()

        return {
            "success": True,
            "message": "Password reset successful."
        }

    @staticmethod
    def set_password(db: Session, user_id: int, password: str):
        if len(password) < 8:
            return {"success": False, "message": "Password must be at least 8 characters."}
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return {"success": False, "message": "User not found."}
        user.hashed_password = hash_password(password)
        db.commit()
        return {"success": True, "message": "Password updated successfully."}
