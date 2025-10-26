FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY . .
RUN go mod download
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o /bin/chat ./cmd/chat

FROM gcr.io/distroless/base-debian12
COPY --from=builder /bin/chat /bin/chat
EXPOSE 8083
USER nonroot:nonroot
ENTRYPOINT ["/bin/chat"]


