import httpx
import pytest

import main


@pytest.mark.anyio
async def test_protected_routes_return_401_without_credentials() -> None:
    transport = httpx.ASGITransport(app=main.app)
    for method, path in [
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/auth/sessions"),
        ("POST", "/api/v1/auth/logout-all"),
        ("DELETE", "/api/v1/auth/sessions/abc"),
    ]:
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.request(method, path)
            assert resp.status_code == 401
            assert resp.json() == {"detail": "Authentication required."}
