# ── Stage 1: Build ──────────────────────────────────────────────────────────
# ── Stage 1: Build ──────────────────────────────────────────
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Copy go.mod first (for caching)
COPY go.mod ./

# Download base deps (optional but good for cache)
RUN go mod download

# Copy full source code
COPY . .

# NOW resolve all dependencies properly
RUN go mod tidy

# Build binary
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /taskflow ./cmd/server

# ── Stage 2: Runtime ─────────────────────────────────────────────────────────
# ── Stage 2 ──
FROM alpine:3.19

RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app

COPY --from=builder /taskflow .
COPY --from=builder /app/migrations /app/migrations   

EXPOSE 8080

CMD ["./taskflow"]
