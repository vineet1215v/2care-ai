"""Configuration for 2Care AI Decision Support Service."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent


def _load_dotenv(env_path: Path) -> None:
    """Lightweight .env loader (no extra dependency required)."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8-sig").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


_load_dotenv(BASE_DIR / ".env")

HEALTH_WALLET_DB = Path(
    os.getenv(
        "HEALTH_WALLET_DB",
        str(PROJECT_ROOT / "backend" / "database" / "health_wallet.db"),
    )
)
UPLOADS_DIR = Path(
    os.getenv("UPLOADS_DIR", str(PROJECT_ROOT / "backend" / "uploads"))
)
FEEDBACK_DB = Path(
    os.getenv("FEEDBACK_DB", str(BASE_DIR / "data" / "ai_feedback.db"))
)
RULES_DIR = BASE_DIR / "rules"
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
PORT = int(os.getenv("AI_PORT", "8000"))

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview").strip()
