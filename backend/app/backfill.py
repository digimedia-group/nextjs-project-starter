from __future__ import annotations

from .storage import backfill_gallery_assets


def main() -> None:
    total, updated = backfill_gallery_assets()
    print(f"Processed {total} log entries; updated {updated} records.")


if __name__ == "__main__":
    main()
