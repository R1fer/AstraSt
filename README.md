# Astra — IT Studio Landing Site

Full-stack landing page for **Astra**, a fictional IT product studio.

- **Backend:** Python · FastAPI · Pydantic · SQLite lead storage (`backend/`)
- **Frontend:** Angular 22 (standalone components, signals, reactive forms) (`frontend/`)

## Quick start

One command starts FastAPI on a free local port and Angular on port `4200` (or the `--port` you pass), with `/api` proxied automatically. The internal API port is dynamically allocated per run so multiple instances can run side-by-side (override with `ASTRA_API_PORT` if needed):

```bash
npm run dev
# or custom port:
npm run dev -- --port 7100
```

Open `http://localhost:4200` (or your custom port).

### First-time setup (already installed in this workspace)

```bash
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
npm --prefix frontend install
```

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status & framework info |
| `GET` | `/api/site` | Aggregate bundle (brand, services, projects, process, stack, testimonials, pricing, FAQs) |
| `GET` | `/api/projects?category=Web` | Filter projects by category (`Web`, `Mobile`, `AI`, `Cloud`) |
| `GET` | `/api/projects/{id}` | Single case study |
| `GET` | `/api/services` | Service catalogue |
| `POST` | `/api/contact` | Submit project brief (saved to `data/astra.db` SQLite) |
| `GET` | `/docs` | Interactive Swagger UI |

## Production build

```bash
npm run build
python -m uvicorn backend.main:app --port 8000
```

FastAPI automatically serves `frontend/dist/frontend/browser` when it exists, including client-side routing fallback.

## Deploy as Hysteria2 VPN masquerade (Russian guide)

Ready-to-use Hysteria2 server config, systemd unit, client config and one-command VPS installer live in [`deploy/`](deploy/) — see [deploy/README.md](deploy/README.md).
