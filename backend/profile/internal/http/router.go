package http

import "github.com/gin-gonic/gin"

func RegisterRoutes(r *gin.Engine, h *Handler) {
	// public
	r.GET("/healthz", h.GetHealth)

	// secured
	api := r.Group("/api/v1")
	api.Use(AuthMiddleware(h.cfg))
	{
		api.GET("/me/profile", h.GetMyProfile)
		api.PUT("/me/profile", h.UpsertMyProfile)
		api.GET("/me/preferences", h.GetMyPreferences)
		api.PUT("/me/preferences", h.UpsertMyPreferences)
		api.GET("/users/:userID/profile", h.GetProfileByID)
	}
}
