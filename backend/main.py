from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from middleware import SecurityMiddleware
from routes.auth import router as auth_router
from routes.health import router as health_router

app = FastAPI(title="changeLume API", version="0.1.0")

# Middleware order (outermost added last): CORSMiddleware -> SecurityMiddleware
app.add_middleware(SecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
)

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")


@app.get("/")
def read_root() -> dict[str, str]:
    return {"service": "changeLume", "status": "running"}
