"""SQLite-backed user accounts, OAuth links, and sessions."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

SESSION_LIFETIME_DAYS = 30
SCRYPT_N = 2**14
SCRYPT_R = 8
SCRYPT_P = 1


@dataclass(slots=True)
class User:
    id: int
    email: str
    display_name: str
    avatar_url: str | None
    created_at: str


class AuthError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P
    )
    return f"{salt.hex()}:{digest.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split(":", 1)
    except ValueError:
        return False
    salt = bytes.fromhex(salt_hex)
    expected = bytes.fromhex(digest_hex)
    candidate = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P
    )
    return hmac.compare_digest(candidate, expected)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class AuthStore:
    def __init__(self, db_path: Path):
        self._db_path = db_path

    def _connect(self) -> sqlite3.Connection:
        self._db_path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self._db_path)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    @contextmanager
    def _session(self):
        db = self._connect()
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def init_schema(self) -> None:
        with self._session() as db:
            db.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT,
                    display_name TEXT NOT NULL,
                    avatar_url TEXT,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS oauth_accounts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    provider TEXT NOT NULL,
                    provider_user_id TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    UNIQUE(provider, provider_user_id)
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );
                """
            )

    def _row_to_user(self, row: sqlite3.Row) -> User:
        return User(
            id=row["id"],
            email=row["email"],
            display_name=row["display_name"],
            avatar_url=row["avatar_url"],
            created_at=row["created_at"],
        )

    def get_user_by_email(self, email: str) -> User | None:
        with self._session() as db:
            row = db.execute(
                "SELECT * FROM users WHERE email = ?", (email.lower(),)
            ).fetchone()
        return self._row_to_user(row) if row else None

    def get_user_by_id(self, user_id: int) -> User | None:
        with self._session() as db:
            row = db.execute(
                "SELECT * FROM users WHERE id = ?", (user_id,)
            ).fetchone()
        return self._row_to_user(row) if row else None

    def create_user_with_password(
        self, email: str, password: str, display_name: str
    ) -> User:
        email = email.strip().lower()
        if not email or "@" not in email:
            raise AuthError("Enter a valid email address.")
        if len(password) < 8:
            raise AuthError("Password must be at least 8 characters.")
        if self.get_user_by_email(email):
            raise AuthError("An account with this email already exists.")

        now = datetime.now(timezone.utc).isoformat()
        with self._session() as db:
            cursor = db.execute(
                "INSERT INTO users (email, password_hash, display_name, avatar_url, created_at) "
                "VALUES (?, ?, ?, NULL, ?)",
                (email, _hash_password(password), display_name.strip() or email.split("@")[0], now),
            )
            user_id = cursor.lastrowid

        return self.get_user_by_id(user_id)

    def authenticate_with_password(self, email: str, password: str) -> User:
        email = email.strip().lower()
        with self._session() as db:
            row = db.execute(
                "SELECT * FROM users WHERE email = ?", (email,)
            ).fetchone()

        if not row or not row["password_hash"]:
            raise AuthError("Incorrect email or password.")
        if not _verify_password(password, row["password_hash"]):
            raise AuthError("Incorrect email or password.")

        return self._row_to_user(row)

    def get_or_create_oauth_user(
        self,
        *,
        provider: str,
        provider_user_id: str,
        email: str | None,
        display_name: str,
        avatar_url: str | None,
    ) -> User:
        with self._session() as db:
            link = db.execute(
                "SELECT user_id FROM oauth_accounts WHERE provider = ? AND provider_user_id = ?",
                (provider, provider_user_id),
            ).fetchone()

            if link:
                row = db.execute(
                    "SELECT * FROM users WHERE id = ?", (link["user_id"],)
                ).fetchone()
                return self._row_to_user(row)

            existing_by_email = None
            if email:
                existing_by_email = db.execute(
                    "SELECT * FROM users WHERE email = ?", (email.lower(),)
                ).fetchone()

            now = datetime.now(timezone.utc).isoformat()

            if existing_by_email:
                user_id = existing_by_email["id"]
            else:
                fallback_email = email or f"{provider}-{provider_user_id}@users.aynx.local"
                cursor = db.execute(
                    "INSERT INTO users (email, password_hash, display_name, avatar_url, created_at) "
                    "VALUES (?, NULL, ?, ?, ?)",
                    (fallback_email.lower(), display_name or fallback_email, avatar_url, now),
                )
                user_id = cursor.lastrowid

            db.execute(
                "INSERT INTO oauth_accounts (user_id, provider, provider_user_id, created_at) "
                "VALUES (?, ?, ?, ?)",
                (user_id, provider, provider_user_id, now),
            )
            row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
            return self._row_to_user(row)

    def create_session(self, user_id: int) -> str:
        token = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        expires = now + timedelta(days=SESSION_LIFETIME_DAYS)

        with self._session() as db:
            db.execute(
                "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) "
                "VALUES (?, ?, ?, ?)",
                (_hash_token(token), user_id, now.isoformat(), expires.isoformat()),
            )

        return token

    def get_user_by_session(self, token: str) -> User | None:
        if not token:
            return None

        with self._session() as db:
            row = db.execute(
                "SELECT sessions.expires_at, users.* FROM sessions "
                "JOIN users ON users.id = sessions.user_id "
                "WHERE sessions.token_hash = ?",
                (_hash_token(token),),
            ).fetchone()

        if not row:
            return None
        if datetime.fromisoformat(row["expires_at"]) < datetime.now(timezone.utc):
            self.delete_session(token)
            return None

        return self._row_to_user(row)

    def delete_session(self, token: str) -> None:
        with self._session() as db:
            db.execute(
                "DELETE FROM sessions WHERE token_hash = ?", (_hash_token(token),)
            )
