import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

DEFAULT_DATA_ROOT = Path(os.environ.get("GENERATOR_DATA_ROOT", PROJECT_ROOT)).expanduser()
DATA_ROOT = DEFAULT_DATA_ROOT.resolve()

STORAGE_ROOT = (DATA_ROOT / "storage").resolve()
LOGS_DIR = (DATA_ROOT / "logs").resolve()
LOG_FILE = LOGS_DIR / "generator_log.jsonl"

# Legacy directories retained for optional backwards compatibility
LEGACY_ARTIFACTS_DIR = (DATA_ROOT / "artifacts").resolve()
LEGACY_THUMBNAILS_DIR = (DATA_ROOT / "thumbnails").resolve()

for directory in (STORAGE_ROOT, LOGS_DIR):
    directory.mkdir(exist_ok=True, parents=True)
