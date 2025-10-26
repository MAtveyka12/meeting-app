package realtime

import (
	"context"
	"strings"
	"sync"

	"github.com/gorilla/websocket"
	"github.com/redis/go-redis/v9"
)

type Hub struct {
	rdb *redis.Client
	// userID -> set of connections
	mu    sync.RWMutex
	conns map[string]map[*websocket.Conn]struct{}
}

func NewHub(rdb *redis.Client) *Hub {
	return &Hub{rdb: rdb, conns: make(map[string]map[*websocket.Conn]struct{})}
}

func (h *Hub) Run() {
	ctx := context.Background()
	pubsub := h.rdb.PSubscribe(ctx, "notifications:*")
	ch := pubsub.Channel()
	for msg := range ch {
		// channel format: notifications:<userID>
		parts := strings.SplitN(msg.Channel, ":", 2)
		if len(parts) != 2 {
			continue
		}
		userID := parts[1]
		h.broadcast(userID, []byte(msg.Payload))
	}
}

func (h *Hub) Register(userID string, c *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.conns[userID] == nil {
		h.conns[userID] = make(map[*websocket.Conn]struct{})
	}
	h.conns[userID][c] = struct{}{}
}

func (h *Hub) Unregister(userID string, c *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if set := h.conns[userID]; set != nil {
		delete(set, c)
		if len(set) == 0 {
			delete(h.conns, userID)
		}
	}
}

func (h *Hub) broadcast(userID string, payload []byte) {
	h.mu.RLock()
	set := h.conns[userID]
	h.mu.RUnlock()
	for c := range set {
		_ = c.WriteMessage(websocket.TextMessage, payload)
	}
}

// Publish sends a message to a user's channel via Redis
func (h *Hub) Publish(userID string, payload []byte) error {
	channel := "notifications:" + userID
	return h.rdb.Publish(context.Background(), channel, payload).Err()
}
