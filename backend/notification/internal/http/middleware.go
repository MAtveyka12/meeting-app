package http

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/meetingapp/notification/internal/config"
	"github.com/meetingapp/notification/internal/security"
)

func AuthMiddleware(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		auth := c.GetHeader("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing bearer token"})
			return
		}
		tokenStr := strings.TrimPrefix(auth, "Bearer ")
		_, claims, err := security.ParseAndValidateAccess(tokenStr, cfg.JWT.Secret, cfg.JWT.Audience, cfg.JWT.Issuer)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
			return
		}
		c.Set("user_id", claims["sub"]) // string
		c.Set("role", claims["role"])   // optional
		c.Next()
	}
}
