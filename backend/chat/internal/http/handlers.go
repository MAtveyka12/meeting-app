package http

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/meetingapp/chat/internal/config"
	"github.com/meetingapp/chat/internal/repository"
)

type Handler struct {
	cfg      *config.Config
	chats    *repository.ChatRepository
	messages *repository.MessageRepository
}

func NewHandler(cfg *config.Config, chats *repository.ChatRepository, messages *repository.MessageRepository) *Handler {
	return &Handler{cfg: cfg, chats: chats, messages: messages}
}

func RegisterRoutes(r *gin.Engine, h *Handler) {
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })

	api := r.Group("/api/v1")
	api.Use(AuthMiddleware(h.cfg))
	{
		api.POST("/chats", h.CreateChat)
		api.GET("/chats", h.ListChats)
		api.POST("/chats/:chatID/messages", h.SendMessage)
		api.GET("/chats/:chatID/messages", h.ListMessages)
	}
}

type createChatRequest struct {
	OtherUserID string `json:"other_user_id" binding:"required"`
}

func (h *Handler) CreateChat(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req createChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	chatID, err := h.chats.CreateChat(c, userID.(string), req.OtherUserID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"chat_id": chatID})
}

func (h *Handler) ListChats(c *gin.Context) {
	userID, _ := c.Get("user_id")
	ids, err := h.chats.ListChatsForUser(c, userID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"chats": ids})
}

type sendMessageRequest struct {
	Body string `json:"body" binding:"required"`
}

func (h *Handler) SendMessage(c *gin.Context) {
	userID, _ := c.Get("user_id")
	chatID := c.Param("chatID")
	var req sendMessageRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// participant check: user must be in chat_participants
	// quick check via listing user chats (simple and safe)
	ids, err := h.chats.ListChatsForUser(c, userID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	allowed := false
	for _, id := range ids {
		if id == chatID {
			allowed = true
			break
		}
	}
	if !allowed {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	if err := h.messages.Send(c, chatID, userID.(string), req.Body); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) ListMessages(c *gin.Context) {
	userID, _ := c.Get("user_id")
	chatID := c.Param("chatID")
	// participant check
	ids, err := h.chats.ListChatsForUser(c, userID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	allowed := false
	for _, id := range ids {
		if id == chatID {
			allowed = true
			break
		}
	}
	if !allowed {
		c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
		return
	}
	msgs, err := h.messages.List(c, chatID, 50, c.Query("before"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"messages": msgs})
}
