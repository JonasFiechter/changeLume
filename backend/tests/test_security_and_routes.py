from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


def test_public_exempt_routes_bypass_security_middleware() -> None:
    assert client.get("/").status_code == 200
    assert client.get("/api/v1/health").json() == {"status": "ok", "service": "changeLume"}

    csrf = client.get("/api/v1/auth/csrf")
    assert csrf.status_code == 200
    assert "csrfToken" in csrf.json()

    providers = client.get("/api/v1/auth/providers")
    assert providers.status_code == 200
    body = providers.json()
    assert body["passwordLogin"] is True
    assert body["selfRegistration"] is True
    assert len(body["ssoProviders"]) >= 1
    assert len(body["externalProviders"]) >= 1


def test_protected_routes_return_401_without_credentials() -> None:
    for method, path in [
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/auth/sessions"),
        ("POST", "/api/v1/auth/logout-all"),
        ("DELETE", "/api/v1/auth/sessions/abc"),
    ]:
        resp = client.request(method, path)
        assert resp.status_code == 401
        assert resp.json() == {"detail": "Authentication required."}


def test_protected_routes_pass_middleware_when_token_present() -> None:
    resp = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer dev-token"})
    assert resp.status_code == 501


def test_sign_in_returns_mocked_user() -> None:
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@acme.io", "password": "secret-password"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "authenticated"
    assert data["user"]["email"] == "alice@acme.io"
    assert data["user"]["fullName"] == "Mocked User"
    assert data["user"]["organization"]["role"] == "owner"
    assert data["csrfToken"]


def test_register_and_sso_shells_validate_types_and_return_501() -> None:
    bad_reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "not-an-email",
            "fullName": "A",
            "organizationName": "O",
            "password": "short",
        },
    )
    assert bad_reg.status_code == 422

    ok_reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "alice@acme.io",
            "fullName": "Alice Chen",
            "organizationName": "Acme Ops",
            "password": "StrongPassword123!",
        },
    )
    assert ok_reg.status_code == 501

    sso = client.get("/api/v1/auth/sso/keycloak/authorize")
    assert sso.status_code == 501

    ext = client.post("/api/v1/auth/external/firebase/verify", json={"idToken": "1234567890"})
    assert ext.status_code == 501
