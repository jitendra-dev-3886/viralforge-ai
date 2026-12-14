import os
from pathlib import Path

from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build


SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"]

REQUIRED_HEADERS = {
    "topic_id",
    "niche",
    "language",
    "topic",
    "platform",
    "content_type",
    "status",
}


def _normalize(value):
    return str(value or "").strip().casefold()


def read_fallback_topics():
    """Read fallback topics from Google Sheets without modifying the sheet."""
    spreadsheet_id = os.getenv("GOOGLE_SHEETS_SPREADSHEET_ID", "").strip()
    worksheet = os.getenv("GOOGLE_SHEETS_WORKSHEET", "FallbackTopics").strip()
    credentials_file = os.getenv(
        "GOOGLE_SHEETS_SERVICE_ACCOUNT_FILE",
        ".secrets/google-sheets-service-account.json",
    ).strip()

    if not spreadsheet_id:
        raise RuntimeError("Google Sheets spreadsheet ID is not configured.")

    if not worksheet:
        raise RuntimeError("Google Sheets worksheet name is not configured.")

    credentials_path = Path(credentials_file)
    if not credentials_path.is_absolute():
        credentials_path = Path(__file__).resolve().parents[2] / credentials_path

    if not credentials_path.is_file():
        raise RuntimeError(
            f"Google Sheets service-account file not found: {credentials_path}"
        )

    credentials = Credentials.from_service_account_file(
        str(credentials_path),
        scopes=SCOPES,
    )

    service = build(
        "sheets",
        "v4",
        credentials=credentials,
        cache_discovery=False,
    )

    response = service.spreadsheets().values().get(
        spreadsheetId=spreadsheet_id,
        range=f"'{worksheet}'!A:H",
    ).execute()

    values = response.get("values", [])
    if not values:
        return []

    headers = [_normalize(header) for header in values[0]]
    missing = REQUIRED_HEADERS - set(headers)

    if missing:
        raise RuntimeError(
            "Google Sheets is missing required columns: "
            + ", ".join(sorted(missing))
        )

    topics = []

    for row in values[1:]:
        record = {
            headers[index]: row[index].strip() if index < len(row) else ""
            for index in range(len(headers))
        }

        if _normalize(record.get("status")) != "active":
            continue

        if not record.get("topic", "").strip():
            continue

        if not record.get("topic_id", "").strip():
            continue

        topics.append(record)

    return topics
