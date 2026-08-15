"""OAuth client registry for social sign-in providers."""

from __future__ import annotations

import time

from authlib.integrations.starlette_client import OAuth
from joserfc import jwt as joserfc_jwt
from joserfc.jwk import ECKey

from app.config import AppSettings


def configured_providers(config: AppSettings) -> dict[str, bool]:
    return {
        "email": True,
        "github": bool(config.github_client_id and config.github_client_secret),
        "google": bool(config.google_client_id and config.google_client_secret),
        "microsoft": bool(
            config.microsoft_client_id and config.microsoft_client_secret
        ),
        "apple": bool(
            config.apple_client_id
            and config.apple_team_id
            and config.apple_key_id
            and config.apple_private_key
        ),
    }


def generate_apple_client_secret(config: AppSettings) -> str:
    """Apple requires a freshly-signed ES256 JWT as the client secret."""
    now = int(time.time())
    header = {"alg": "ES256", "kid": config.apple_key_id}
    payload = {
        "iss": config.apple_team_id,
        "iat": now,
        "exp": now + 3600,
        "aud": "https://appleid.apple.com",
        "sub": config.apple_client_id,
    }
    pem = config.apple_private_key.replace("\\n", "\n")
    key = ECKey.import_key(pem)
    return joserfc_jwt.encode(header, payload, key)


def build_oauth(config: AppSettings) -> OAuth:
    oauth = OAuth()
    flags = configured_providers(config)

    if flags["github"]:
        oauth.register(
            name="github",
            client_id=config.github_client_id,
            client_secret=config.github_client_secret,
            access_token_url="https://github.com/login/oauth/access_token",
            authorize_url="https://github.com/login/oauth/authorize",
            api_base_url="https://api.github.com/",
            client_kwargs={"scope": "read:user user:email"},
        )

    if flags["google"]:
        oauth.register(
            name="google",
            client_id=config.google_client_id,
            client_secret=config.google_client_secret,
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={"scope": "openid email profile"},
        )

    if flags["microsoft"]:
        oauth.register(
            name="microsoft",
            client_id=config.microsoft_client_id,
            client_secret=config.microsoft_client_secret,
            server_metadata_url=(
                f"https://login.microsoftonline.com/{config.microsoft_tenant}"
                "/v2.0/.well-known/openid-configuration"
            ),
            client_kwargs={"scope": "openid email profile"},
        )

    if flags["apple"]:
        oauth.register(
            name="apple",
            client_id=config.apple_client_id,
            client_secret=generate_apple_client_secret(config),
            server_metadata_url="https://appleid.apple.com/.well-known/openid-configuration",
            client_kwargs={
                "scope": "openid email name",
                "response_mode": "form_post",
            },
        )

    return oauth
