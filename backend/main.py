"""FastAPI application for the Astra IT-studio landing site."""

import os
import secrets
import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field, field_validator

from . import data

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.environ.get("ASTRA_DB_PATH", ROOT_DIR / "data" / "astra.db"))
DIST_DIR = ROOT_DIR / "frontend" / "dist" / "frontend" / "browser"


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS leads (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                company TEXT,
                budget TEXT NOT NULL,
                services TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


expose_docs = os.environ.get("ASTRA_EXPOSE_DOCS", "1").lower() not in {"0", "false", "no"}

app = FastAPI(
    title="Astra Studio API",
    description="Backend API powering the Astra IT-studio landing page.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if expose_docs else None,
    redoc_url="/redoc" if expose_docs else None,
    openapi_url="/openapi.json" if expose_docs else None,
)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    if request.url.path.startswith("/assets/"):
        response.headers.setdefault("Cache-Control", "public, max-age=31536000, immutable")
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200",
        "http://localhost:7100",
        "http://127.0.0.1:7100",
        "http://localhost:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    company: str | None = Field(default=None, max_length=120)
    budget: str = Field(default="Not sure yet", max_length=60)
    services: list[str] = Field(default_factory=list, max_length=8)
    message: str = Field(min_length=15, max_length=3000)

    @field_validator("name", "message")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()


class ContactResponse(BaseModel):
    ok: bool
    reference: str
    message: str
    eta: str


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "astra-api", "framework": "FastAPI", "version": app.version}


@app.get("/api/site")
def site_bundle():
    """Single aggregate endpoint so the landing page renders in one round trip."""
    return {
        "brand": {
            "name": "Astra",
            "tagline": "We engineer digital products built for orbit.",
            "email": "hello@astra.studio",
            "phone": "+1 (415) 555-0198",
            "location": "Berlin · New York · Remote worldwide",
        },
        "stats": data.STATS,
        "clients": data.CLIENTS,
        "services": data.SERVICES,
        "projects": data.PROJECTS,
        "process": data.PROCESS,
        "stack": data.STACK,
        "testimonials": data.TESTIMONIALS,
        "engagementModels": data.ENGAGEMENT_MODELS,
        "faqs": data.FAQS,
    }


@app.get("/api/services")
def list_services():
    return data.SERVICES


@app.get("/api/projects")
def list_projects(category: str | None = Query(default=None)):
    if not category or category.lower() == "all":
        return data.PROJECTS
    return [p for p in data.PROJECTS if category.lower() in [c.lower() for c in p["categories"]]]


@app.get("/api/projects/{project_id}")
def get_project(project_id: str):
    project = next((p for p in data.PROJECTS if p["id"] == project_id), None)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@app.get("/api/process")
def list_process():
    return data.PROCESS


@app.get("/api/stack")
def list_stack():
    return data.STACK


@app.post("/api/contact", response_model=ContactResponse, status_code=201)
def submit_contact(payload: ContactRequest):
    reference = f"AST-{secrets.token_hex(3).upper()}"
    services_str = ", ".join(payload.services) if payload.services else "General inquiry"
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        conn.execute(
            """
            INSERT INTO leads (id, name, email, company, budget, services, message)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                reference,
                payload.name,
                str(payload.email),
                payload.company,
                payload.budget,
                services_str,
                payload.message,
            ),
        )
        conn.commit()
    return ContactResponse(
        ok=True,
        reference=reference,
        message=f"Thanks, {payload.name.split()[0]}. Your brief is with our engineering leads.",
        eta="We'll reply within one business day.",
    )


# Serve production build if available (API routes above take precedence).
if (DIST_DIR / "index.html").exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        candidate = (DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and str(candidate).startswith(str(DIST_DIR.resolve())):
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
