package http

import (
	"encoding/json"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"

	"github.com/meetingapp/notification/internal/config"
	"github.com/meetingapp/notification/internal/realtime"
	"github.com/meetingapp/notification/internal/repository"
)

type Handler struct {
	cfg  *config.Config
	hub  *realtime.Hub
	repo *repository.NotificationRepository
}

func NewHandler(cfg *config.Config, hub *realtime.Hub, repo *repository.NotificationRepository) *Handler {
	return &Handler{cfg: cfg, hub: hub, repo: repo}
}

func RegisterRoutes(r *gin.Engine, h *Handler) {
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })

	r.GET("/ws", h.wsHandler)

	api := r.Group("/api/v1")
	api.Use(AuthMiddleware(h.cfg))
	{
		api.POST("/notify", h.Notify)
	}
}

var upgrader = websocket.Upgrader{CheckOrigin: func(r *http.Request) bool { return true }}

func (h *Handler) wsHandler(c *gin.Context) {
	// JWT from query or header
	token := c.Query("token")
	if token == "" {
		auth := c.GetHeader("Authorization")
		if len(auth) > 7 && auth[:7] == "Bearer " {
			token = auth[7:]
		}
	}
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
		return
	}
	_, claims, err := parseJWT(token, h.cfg)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}
	userID, _ := claims["sub"].(string)

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	h.hub.Register(userID, conn)
	defer func() { h.hub.Unregister(userID, conn); _ = conn.Close() }()

	for {
		if _, _, err := conn.ReadMessage(); err != nil {
			break
		}
	}
}

type notifyRequest struct {
	UserID  string                 `json:"user_id" binding:"required"`
	Kind    string                 `json:"kind" binding:"required"`
	Payload map[string]interface{} `json:"payload" binding:"required"`
}

func (h *Handler) Notify(c *gin.Context) {
	var req notifyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	b, _ := json.Marshal(req.Payload)
	if err := h.repo.Create(c, req.UserID, req.Kind, b); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	// publish to redis; hub is subscribed and will fan-out to WS
	_ = h.hub.Publish(req.UserID, b)
	c.Status(http.StatusNoContent)
}
