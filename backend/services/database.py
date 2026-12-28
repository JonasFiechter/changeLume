"""SQLAlchemy engine and session setup."""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./changelume.db")
_engine_options: dict[str, bool] = {}
if DATABASE_URL.startswith("sqlite"):
    _engine_options["check_same_thread"] = False

engine = create_engine(DATABASE_URL, connect_args=_engine_options)
SessionLocal = sessionmaker(bind=engine, autoflush=True, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base class for SQLAlchemy models."""
