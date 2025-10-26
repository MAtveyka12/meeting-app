FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY . .
RUN go mod download
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o /bin/profile ./cmd/profile

FROM gcr.io/distroless/base-debian12
COPY --from=builder /bin/profile /bin/profile
EXPOSE 8081
USER nonroot:nonroot
ENTRYPOINT ["/bin/profile"]


