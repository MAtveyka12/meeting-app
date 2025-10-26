package http

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"encoding/json"

	"github.com/meetingapp/profile/internal/config"
	"github.com/meetingapp/profile/internal/domain"
	"github.com/meetingapp/profile/internal/notify"
	"github.com/meetingapp/profile/internal/repository"
)

type Handler struct {
	cfg      *config.Config
	profiles *repository.ProfileRepository
	prefs    *repository.PreferencesRepository
}

func NewHandler(cfg *config.Config, profiles *repository.ProfileRepository, prefs *repository.PreferencesRepository) *Handler {
	return &Handler{cfg: cfg, profiles: profiles, prefs: prefs}
}

func (h *Handler) GetHealth(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// routes are defined in router.go

func (h *Handler) GetMyProfile(c *gin.Context) {
	userID, _ := c.Get("user_id")
	p, err := h.profiles.GetByUserID(c, userID.(string))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "profile not found"})
		return
	}
	c.JSON(http.StatusOK, p)
}

func (h *Handler) GetProfileByID(c *gin.Context) {
	userID := c.Param("userID")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing userID"})
		return
	}

	p, err := h.profiles.GetByUserID(c, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "profile not found"})
		return
	}
	c.JSON(http.StatusOK, p)
}

type upsertProfileRequest struct {
	Name            string   `json:"name"`
	Role            string   `json:"role"`
	ResearchArea    string   `json:"research_area"`
	ResearchAreas   []string `json:"research_areas"`
	ExperienceYears int      `json:"experience_years"`
	EducationLevel  string   `json:"education_level"`
	Location        string   `json:"location"`
	Bio             string   `json:"bio"`
	Skills          []string `json:"skills"`
	Publications    []string `json:"publications"`
	AvatarURL       string   `json:"avatar_url"`
}

func (h *Handler) UpsertMyProfile(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req upsertProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	p := &domain.Profile{
		UserID:          userID.(string),
		Name:            req.Name,
		Role:            req.Role,
		ResearchArea:    req.ResearchArea,
		ResearchAreas:   req.ResearchAreas,
		ExperienceYears: req.ExperienceYears,
		EducationLevel:  req.EducationLevel,
		Location:        req.Location,
		Bio:             req.Bio,
		Skills:          req.Skills,
		Publications:    req.Publications,
		AvatarURL:       req.AvatarURL,
	}
	if err := h.profiles.Upsert(c, p); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	// fire-and-forget notification
	_ = func() error {
		b, _ := json.Marshal(gin.H{"kind": "profile_updated", "user_id": p.UserID})
		return notify.Publish(p.UserID, b)
	}()
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (h *Handler) GetMyPreferences(c *gin.Context) {
	userID, _ := c.Get("user_id")
	m, err := h.prefs.GetByUserID(c, userID.(string))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "preferences not found"})
		return
	}
	c.JSON(http.StatusOK, m)
}

type upsertPreferencesRequest struct {
	PreferredRoles        []string `json:"preferred_roles"`
	MinExperience         int      `json:"min_experience"`
	PreferredAreas        []string `json:"preferred_areas"`
	PreferredInstitutions []string `json:"preferred_institutions"`
}

func (h *Handler) UpsertMyPreferences(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req upsertPreferencesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	m := &domain.MatchPreferences{
		UserID:                userID.(string),
		PreferredRoles:        req.PreferredRoles,
		MinExperience:         req.MinExperience,
		PreferredAreas:        req.PreferredAreas,
		PreferredInstitutions: req.PreferredInstitutions,
	}
	if err := h.prefs.Upsert(c, m); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
