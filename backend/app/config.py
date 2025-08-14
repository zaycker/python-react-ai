from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@db:5432/legaldb"
    STORAGE_DIR: str = "/app/storage"
    CORS_ORIGINS: str | None = "http://localhost:5173"

    # File upload settings
    MAX_FILE_SIZE: int = 50 * 1024 * 1024  # 50MB
    ALLOWED_FILE_TYPES: List[str] = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".docx"]

    # Processing settings
    ENABLE_BACKGROUND_PROCESSING: bool = True
    PROCESSING_TIMEOUT: int = 300  # 5 minutes

    # Storage settings
    ORGANIZE_BY_DATE: bool = True  # Organize files in date-based folders
    KEEP_ORIGINAL_FILENAME: bool = False  # Use UUID instead

    @property
    def cors_origins_list(self) -> List[str]:
        if not self.CORS_ORIGINS:
            return []
        # split by comma or semicolon
        parts = [p.strip() for p in str(self.CORS_ORIGINS).replace(";", ",").split(",")]
        return [p for p in parts if p]

    def ensure_dirs(self) -> None:
        """Ensure storage directories exist"""
        os.makedirs(self.STORAGE_DIR, exist_ok=True)

        # Create subdirectories for organization
        if self.ORGANIZE_BY_DATE:
            from datetime import datetime
            today = datetime.now().strftime("%Y/%m")
            date_path = os.path.join(self.STORAGE_DIR, today)
            os.makedirs(date_path, exist_ok=True)

    def get_storage_path(self, filename: str, unique_id: str) -> str:
        """Get the full storage path for a file"""
        from datetime import datetime
        from pathlib import Path

        # Get file extension
        ext = Path(filename).suffix.lower()

        if self.ORGANIZE_BY_DATE:
            # Organize by date: storage/2025/01/uuid.pdf
            today = datetime.now().strftime("%Y/%m")
            date_dir = os.path.join(self.STORAGE_DIR, today)
            os.makedirs(date_dir, exist_ok=True)

            if self.KEEP_ORIGINAL_FILENAME:
                # Keep original filename with UUID prefix
                safe_filename = f"{unique_id}_{filename}"
            else:
                # Use UUID with original extension
                safe_filename = f"{unique_id}{ext}"

            return os.path.join(date_dir, safe_filename)
        else:
            # Flat structure
            if self.KEEP_ORIGINAL_FILENAME:
                safe_filename = f"{unique_id}_{filename}"
            else:
                safe_filename = f"{unique_id}{ext}"

            return os.path.join(self.STORAGE_DIR, safe_filename)


settings = Settings()
