import os


class SubtitleClient:
    @staticmethod
    def seconds_to_timestamp(seconds: float) -> str:
        total_milliseconds = max(0, round(float(seconds) * 1000))
        hours, remainder = divmod(total_milliseconds, 3_600_000)
        minutes, remainder = divmod(remainder, 60_000)
        whole_seconds, milliseconds = divmod(remainder, 1000)
        return f"{hours:02}:{minutes:02}:{whole_seconds:02},{milliseconds:03}"

    @staticmethod
    def generate_cues(
        text: str,
        duration: float,
        words_per_line: int = 6,
        weight_by_words: bool = False,
    ):
        words = str(text or "").split()
        chunk_size = max(1, int(words_per_line))
        lines = [" ".join(words[index:index + chunk_size])
                 for index in range(0, len(words), chunk_size)]
        if not lines:
            return []
        total_words = max(1, len(words))
        duration = max(0.1, float(duration))
        current = 0.0
        cues = []
        for index, line in enumerate(lines):
            share = (len(line.split()) / total_words if weight_by_words
                     else 1 / len(lines))
            end = duration if index == len(lines) - 1 else current + duration * share
            cues.append((current, end, line))
            current = end
        return cues

    @staticmethod
    def generate_srt(
        text: str,
        duration: float,
        output_path: str,
        words_per_line: int = 6,
        weight_by_words: bool = False,
    ):
        folder = os.path.dirname(output_path)
        if folder:
            os.makedirs(folder, exist_ok=True)
        cues = SubtitleClient.generate_cues(
            text, duration, words_per_line=words_per_line,
            weight_by_words=weight_by_words,
        )
        with open(output_path, "w", encoding="utf-8") as file:
            for index, (start, end, line) in enumerate(cues, start=1):
                file.write(f"{index}\n")
                file.write(
                    f"{SubtitleClient.seconds_to_timestamp(start)} --> "
                    f"{SubtitleClient.seconds_to_timestamp(end)}\n"
                )
                file.write(f"{line}\n\n")

        return output_path
