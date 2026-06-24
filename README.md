# Dataset API

A full-stack application for uploading, managing, visualising, and comparing geospatial CSV datasets across Bangladesh upazilas.

## Stack

| Layer | Technology |
|---|---|
| Backend | Go, Gin, GORM, PostgreSQL |
| Frontend | React 18, TypeScript, Vite, TailwindCSS |
| Auth | JWT (HS256), bcrypt, Role-based access (admin / user) |
| Maps | React Leaflet + CartoDB dark tiles, Choropleth |
| Charts | Recharts (Bar, Line, Area, Pie, Grouped, Growth) |
| Exports | SheetJS (Excel), jsPDF + AutoTable (PDF), native CSV |
| Container | Docker, docker-compose |
| CI/CD | GitHub Actions |

## Quick start (Docker)

```bash
cp .env.example .env          # fill in JWT_SECRET and DB_PASSWORD
docker compose up -d          # starts postgres, backend, frontend
docker compose run seed       # seed demo users + datasets
```

- App: http://localhost  
- API: http://localhost:8080/api  
- Swagger: http://localhost:8080/swagger/index.html

## Local development

### Backend

```bash
cp .env.example .env
go run ./cmd/main.go           # starts on :8080
go run ./cmd/seed              # seed demo data (optional)
go test ./...                  # run all unit tests
```

### Frontend

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev                    # :5173 with proxy to :8080
```

### Map GeoJSON

Place a Bangladesh Upazila boundary file at `frontend/public/bangladesh-upazilas.geojson`.

Supported property names (tried in order): `name`, `NAME`, `NAME_3`, `ADM3_EN`, `upazila`, `Upazila`, `Upazila_N`, `thana`

Common sources:
- **GADM 4.1** Level 3 (`NAME_3` property) — https://gadm.org
- **OCHA** Bangladesh boundaries (`ADM3_EN` property) — https://data.humdata.org/dataset/cod-ab-bgd

## Architecture

```
project/
├── cmd/
│   ├── main.go              # server entry-point
│   └── seed/main.go         # database seeder
├── configs/                 # DB connection, env loading
├── internal/
│   ├── dto/                 # request / response shapes
│   ├── handlers/            # HTTP layer (Gin)
│   ├── middleware/          # JWT auth, RBAC, logger, error handler
│   ├── models/              # GORM models
│   ├── parser/              # CSV auto-type-detection parser
│   ├── repositories/        # DB queries (GORM)
│   └── services/            # business logic, comparison engine
├── migrations/              # SQL migration files
├── Dockerfile               # multi-stage backend image
├── docker-compose.yml
├── .env.example
└── frontend/
    ├── src/
    │   ├── api/             # axios + typed API functions
    │   ├── components/      # layout, UI widgets, chart components
    │   ├── pages/           # Dashboard, Map, Charts, Analytics, Comparison
    │   ├── store/           # Zustand (auth, sidebar)
    │   ├── types/           # TypeScript interfaces
    │   └── utils/           # choropleth colour scale, CSV/Excel/PDF export
    ├── public/              # static assets (place GeoJSON here)
    ├── Dockerfile           # multi-stage Nginx image
    └── nginx.conf
```

## Pages

| Page | Route | Description |
|---|---|---|
| Login | `/login` | JWT authentication |
| Register | `/register` | Account creation |
| Dashboard | `/dashboard` | Stats cards + recent datasets |
| Datasets | `/datasets` | Searchable / paginated list |
| Upload | `/datasets/upload` | CSV drag-and-drop (admin only) |
| Detail | `/datasets/:id` | Dynamic table, sort, pagination |
| Map | `/map` | Choropleth map with column selector |
| Charts | `/charts` | Bar, Line, Area, Pie with column selector |
| Analytics | `/analytics` | Max/Min/Avg/Median/Total + Top & Bottom 10 |
| Comparison | `/comparison` | Side-by-side dataset comparison with diff map + exports |

## API reference

All endpoints are prefixed with `/api`.

### Auth (public)

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Obtain JWT |
| GET | `/auth/me` | Current user |

### Datasets (JWT required)

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/datasets` | any | Paginated list |
| GET | `/datasets/:id` | any | Metadata + columns |
| GET | `/datasets/:id/rows` | any | Paginated rows |
| GET | `/datasets/:id/all-rows` | any | All rows (maps/charts) |
| POST | `/datasets/upload` | admin | Upload CSV |
| DELETE | `/datasets/:id` | admin | Delete |

### Comparison (JWT required)

```
GET /comparison?dataset_a_id=1&dataset_b_id=2&column=Population
```

Returns per-upazila: Old Value, New Value, Difference, Growth % and aggregate stats.

### Admin (admin role required)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Dashboard aggregates |

## Role-based access

| Role | Capabilities |
|---|---|
| `admin` | Full CRUD + admin stats |
| `user` | Read-only: list, view, compare, charts, map, analytics |

Demo credentials (after seeding):

| Email | Password | Role |
|---|---|---|
| `admin@example.com` | `Admin@1234` | admin |
| `user@example.com` | `User@1234` | user |

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | HTTP listen port |
| `GIN_MODE` | `debug` | `debug` or `release` |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | DB username |
| `DB_PASSWORD` | — | DB password |
| `DB_NAME` | `dataset_db` | Database name |
| `DB_SSLMODE` | `disable` | `disable` / `require` |
| `JWT_SECRET` | — | HS256 signing key |
| `JWT_EXPIRY` | `24h` | Token lifetime |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated CORS origins |
| `UPLOAD_DIR` | `uploads` | Temp CSV upload directory |
| `MAX_UPLOAD_SIZE_MB` | `50` | Max CSV size |

## Testing

```bash
# All tests
go test ./...

# With coverage
go test ./internal/... -coverprofile=coverage.out
go tool cover -html=coverage.out

# Frontend type check
cd frontend && npx tsc --noEmit
```

## Generating Swagger docs

```bash
go install github.com/swaggo/swag/cmd/swag@latest
swag init -g cmd/main.go --output docs
```
