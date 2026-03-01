from __future__ import annotations

from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.models import FileRecord


class LocalFileStorage:
    def __init__(self, root_dir: str) -> None:
        self.root = Path(root_dir)
        self.root.mkdir(parents=True, exist_ok=True)

    async def save_upload(self, upload: UploadFile) -> FileRecord:
        file_id = f"file_{uuid4().hex[:12]}"
        suffix = Path(upload.filename or "upload.bin").suffix
        target = self.root / f"{file_id}{suffix}"

        contents = await upload.read()
        target.write_bytes(contents)

        return FileRecord(
            file_id=file_id,
            filename=upload.filename or target.name,
            path=str(target.resolve()),
            content_type=upload.content_type,
        )


file_storage = LocalFileStorage("support-agent/data/uploads")
