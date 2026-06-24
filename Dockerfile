# ── Stage 1: build ───────────────────────────────────────────────────────────
FROM golang:alpine AS builder

WORKDIR /app

# Download dependencies first (cached layer)
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/server ./cmd/main.go && \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/seed ./cmd/seed

# ── Stage 2: minimal runtime ─────────────────────────────────────────────────
FROM alpine:3.20

RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app
COPY --from=builder /app/server .
COPY --from=builder /app/seed .

# Uploads directory (can be overridden by volume mount)
RUN mkdir -p /app/uploads

EXPOSE 8080

CMD ["/app/server"]
