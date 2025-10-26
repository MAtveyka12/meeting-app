# syntax=docker/dockerfile:1

FROM golang:1.24.3-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o /bin/auth ./cmd/auth

FROM gcr.io/distroless/base-debian12:nonroot
WORKDIR /
COPY --from=builder /bin/auth /auth
EXPOSE 8080
USER nonroot:nonroot
ENTRYPOINT ["/auth"]


