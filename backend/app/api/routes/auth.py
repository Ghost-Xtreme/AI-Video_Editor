"""Email/password and social sign-in (GitHub, Google, Microsoft, Apple)."""

from __future__ import annotations

import logging

from authlib.integrations.base_client.errors import OAuthError
from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel, EmailStr

from app.api.dependencies import ServiceContainer, get_container
from app.core.errors import (
    OAuthNotConfiguredError,
    UnauthorizedError,
    ValidationError,
)
from app.services.auth_store import AuthError, User
from app.services.oauth_registry import (
    configured_providers,
    generate_apple_client_secret,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Auth"])

SESSION_COOKIE = "aynx_session"


class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    display_name: str = ""


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def _user_payload(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "display_name": user.display_name,
        "avatar_url": user.avatar_url,
    }


def _set_session_cookie(response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=60 * 60 * 24 * 30,
        httponly=True,
        samesite="lax",
        secure=False,
        path="/",
    )


def get_current_user(
    request: Request,
    container: ServiceContainer = Depends(get_container),
) -> User | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    return container.auth.get_user_by_session(token)


def require_user(
    request: Request,
    container: ServiceContainer = Depends(get_container),
) -> User:
    user = get_current_user(request, container)
    if not user:
        raise UnauthorizedError()
    return user


@router.get("/auth/providers")
def auth_providers(
    container: ServiceContainer = Depends(get_container),
) -> dict:
    return configured_providers(container.config)


@router.get("/auth/me")
def auth_me(user: User | None = Depends(get_current_user)) -> dict | None:
    # Session discovery is a normal boot-time probe, not an authorization
    # failure. Protected routes still use require_user and return 401.
    return _user_payload(user) if user else None


@router.post("/auth/signup")
def auth_signup(
    payload: SignupRequest,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    try:
        user = container.auth.create_user_with_password(
            email=payload.email,
            password=payload.password,
            display_name=payload.display_name,
        )
    except AuthError as error:
        raise ValidationError(error.message) from error

    token = container.auth.create_session(user.id)
    response = JSONResponse(content=_user_payload(user))
    _set_session_cookie(response, token)
    return response


@router.post("/auth/login")
def auth_login(
    payload: LoginRequest,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    try:
        user = container.auth.authenticate_with_password(
            email=payload.email,
            password=payload.password,
        )
    except AuthError as error:
        raise UnauthorizedError(error.message) from error

    token = container.auth.create_session(user.id)
    response = JSONResponse(content=_user_payload(user))
    _set_session_cookie(response, token)
    return response


@router.post("/auth/logout")
def auth_logout(
    request: Request,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        container.auth.delete_session(token)

    response = JSONResponse(content={"ok": True})
    response.delete_cookie(SESSION_COOKIE, path="/")
    return response


async def _extract_profile(
    provider: str, client, token: dict
) -> tuple[str, str | None, str, str | None]:
    if provider == "github":
        resp = await client.get("user", token=token)
        profile = resp.json()
        email = profile.get("email")
        if not email:
            emails_resp = await client.get("user/emails", token=token)
            for item in emails_resp.json():
                if item.get("primary") and item.get("verified"):
                    email = item.get("email")
                    break
        return (
            str(profile["id"]),
            email,
            profile.get("name") or profile.get("login") or "GitHub user",
            profile.get("avatar_url"),
        )

    userinfo = token.get("userinfo")
    if userinfo is None:
        userinfo = await client.userinfo(token=token)

    email = userinfo.get("email")
    return (
        str(userinfo.get("sub")),
        email,
        userinfo.get("name") or (email or "").split("@")[0] or f"{provider} user",
        userinfo.get("picture"),
    )


@router.get("/auth/{provider}/start", name="oauth_start")
async def oauth_start(
    provider: str,
    request: Request,
    container: ServiceContainer = Depends(get_container),
):
    flags = configured_providers(container.config)
    if provider not in flags or not flags[provider] or provider == "email":
        raise OAuthNotConfiguredError(provider)

    client = container.oauth.create_client(provider)
    redirect_uri = str(request.url_for("oauth_callback", provider=provider))
    return await client.authorize_redirect(request, redirect_uri)


@router.api_route(
    "/auth/{provider}/callback", methods=["GET", "POST"], name="oauth_callback"
)
async def oauth_callback(
    provider: str,
    request: Request,
    container: ServiceContainer = Depends(get_container),
):
    flags = configured_providers(container.config)
    if provider not in flags or not flags[provider] or provider == "email":
        raise OAuthNotConfiguredError(provider)

    client = container.oauth.create_client(provider)

    if provider == "apple":
        client.client_secret = generate_apple_client_secret(container.config)

    try:
        token = await client.authorize_access_token(request)
        provider_user_id, email, display_name, avatar_url = await _extract_profile(
            provider, client, token
        )
    except OAuthError as error:
        logger.warning("OAuth callback failed for %s: %s", provider, error)
        return RedirectResponse(
            url=f"{container.config.frontend_url}/?auth_error=1",
            status_code=303,
        )

    user = container.auth.get_or_create_oauth_user(
        provider=provider,
        provider_user_id=provider_user_id,
        email=email,
        display_name=display_name,
        avatar_url=avatar_url,
    )
    session_token = container.auth.create_session(user.id)

    response = RedirectResponse(url=f"{container.config.frontend_url}/", status_code=303)
    _set_session_cookie(response, session_token)
    return response
