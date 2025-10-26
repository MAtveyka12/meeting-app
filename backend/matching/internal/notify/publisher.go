package notify

import (
	"context"
	"os"

	"github.com/redis/go-redis/v9"
)

var client *redis.Client

func getClient() *redis.Client {
	if client != nil {
		return client
	}
	addr := os.Getenv("NOTIF_REDIS_ADDR")
	if addr == "" {
		addr = "host.docker.internal:6379"
	}
	pwd := os.Getenv("NOTIF_REDIS_PASSWORD")
	db := 0
	client = redis.NewClient(&redis.Options{Addr: addr, Password: pwd, DB: db})
	return client
}

func Publish(userID string, payload []byte) error {
	prefix := os.Getenv("NOTIF_REDIS_CHANNEL_PREFIX")
	if prefix == "" {
		prefix = "notifications:"
	}
	ch := prefix + userID
	return getClient().Publish(context.Background(), ch, payload).Err()
}
