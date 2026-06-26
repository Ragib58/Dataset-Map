# ── Stage 1: build frontend ───────────────────────────────────────────────────
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install --legacy-peer-deps

COPY frontend/ .
RUN npm run build

# ── Stage 2: build backend ────────────────────────────────────────────────────
FROM golang:alpine AS backend-builder

WORKDIR /app

# Download dependencies first (cached layer)
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/server ./cmd/main.go && \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/seed ./cmd/seed

# ── Stage 3: minimal runtime ──────────────────────────────────────────────────
FROM alpine:3.20

RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app
COPY --from=backend-builder /app/server .
COPY --from=backend-builder /app/seed .

# Frontend static files served by the Go server
COPY --from=frontend-builder /app/frontend/dist /app/public

# Uploads directory (can be overridden by volume mount)
RUN mkdir -p /app/uploads

EXPOSE 8080

CMD ["/app/server"]
