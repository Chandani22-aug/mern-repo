# Dockerizing this MERN app

This repository contains a React frontend and an Express/Mongoose backend. The provided Docker setup runs:

- MongoDB (mongo:6)
- Backend API (Node 20-alpine)
- Frontend (built React app served by nginx)

## Files added

- `backend/Dockerfile` – Node runtime for API
- `backend/.dockerignore` – prune build context
- `frontend/Dockerfile` – multi-stage build + nginx runtime
- `frontend/nginx.conf` – SPA fallback
- `frontend/.dockerignore` – prune build context
- `docker-compose.yml` – Orchestrates mongo, backend, frontend

## Prerequisites
- Docker Desktop installed and running

## Quick start

```powershell
# From repository root
cd "d:\Chandani MTech Project\mern-ecommerce"

# Build and run all services
docker compose up --build
```

Then open:
- Frontend: http://localhost:8080
- Backend: http://localhost:8000
- MongoDB: mongodb://localhost:27017

## Environment variables
The backend expects:
- `MONGO_URI` – set in `docker-compose.yml` to `mongodb://mongo:27017/mern_ecommerce`
- `ORIGIN` – allowed CORS origin; set to `http://localhost:8080`
- Add your own secrets (e.g., `JWT_SECRET`, `EMAIL_*`) under `backend.environment` in `docker-compose.yml`.

The frontend build takes one build arg:
- `REACT_APP_BASE_URL` – API base URL used by axios. In compose it's set to `http://localhost:8000`.

If you change exposed ports, update these values accordingly.

## Uploads persistence
The backend serves images from `/uploads`. A bind mount keeps them on the host:

```yaml
volumes:
  - ./backend/uploads:/app/uploads
```

Place files in `backend/uploads` and they will be available at:
```
http://localhost:8000/uploads/<filename>
```

## Seeding data
Run the seed script inside the backend container (one-time):

```powershell
# In a second terminal while compose is up
docker compose exec backend npm run seed
```

## Common tweaks
- Want to change the frontend port? Edit `frontend.ports` (host side) and `backend.environment.ORIGIN`.
- Want the frontend to call API via reverse-proxy instead of `localhost:8000`? Set `REACT_APP_BASE_URL` to `/api` and add an nginx `location /api { proxy_pass http://backend:8000; }` block (not needed for current setup).

## Clean up
```powershell
docker compose down -v
```
This stops containers and removes the Mongo volume.
