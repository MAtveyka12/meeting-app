package http

import (
	"math"
	"net/http"
	"sort"

	"github.com/gin-gonic/gin"

	"encoding/json"

	"github.com/meetingapp/matching/internal/config"
	"github.com/meetingapp/matching/internal/notify"
	"github.com/meetingapp/matching/internal/repository"
	"github.com/meetingapp/matching/internal/service"
)

type Handler struct {
	cfg     *config.Config
	recs    *repository.RecommendationRepository
	likes   *repository.LikeRepository
	matches *repository.MatchRepository
}

func NewHandler(cfg *config.Config, recs *repository.RecommendationRepository, likes *repository.LikeRepository, matches *repository.MatchRepository) *Handler {
	return &Handler{cfg: cfg, recs: recs, likes: likes, matches: matches}
}

func RegisterRoutes(r *gin.Engine, h *Handler) {
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })

	api := r.Group("/api/v1")
	api.Use(AuthMiddleware(h.cfg))
	{
		api.GET("/recommendations", h.GetRecommendations)
		api.POST("/like/:toUserID", h.PostLike)
		api.GET("/matches", h.GetMatches)
	}
}

func (h *Handler) GetRecommendations(c *gin.Context) {
	userID, _ := c.Get("user_id")
	uid := userID.(string)

	me, err := h.recs.GetProfile(c, uid)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "profile required"})
		return
	}
	pref, _ := h.recs.GetPreferences(c, uid) // optional

	// fetch candidates (limit e.g. 200 for scoring)
	candidates, err := h.recs.ListCandidates(c, uid, pref, 200)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}

	meCand := service.Candidate{UserID: me.UserID, Role: me.Role, ResearchAreas: me.ResearchAreas, Publications: me.Publications, Location: me.Location}
	var scored []struct {
		Profile repository.Profile
		Score   float64
	}
	for _, cand := range candidates {
		sc := service.Score(meCand, service.Preferences{
			PreferredRoles:        prefOrNil(pref, func(p *repository.Preferences) []string { return p.PreferredRoles }),
			MinExperience:         prefOrZero(pref, func(p *repository.Preferences) int { return p.MinExperience }),
			PreferredAreas:        prefOrNil(pref, func(p *repository.Preferences) []string { return p.PreferredAreas }),
			PreferredInstitutions: prefOrNil(pref, func(p *repository.Preferences) []string { return p.PreferredInstitutions }),
		}, service.Candidate{UserID: cand.UserID, Role: cand.Role, ResearchAreas: cand.ResearchAreas, Publications: cand.Publications, Location: cand.Location})
		if !math.IsNaN(sc) && sc > 0 {
			scored = append(scored, struct {
				Profile repository.Profile
				Score   float64
			}{cand, sc})
		}
	}
	sort.Slice(scored, func(i, j int) bool { return scored[i].Score > scored[j].Score })

	// map to response
	out := make([]gin.H, 0, len(scored))
	for _, s := range scored {
		out = append(out, gin.H{
			"user_id":        s.Profile.UserID,
			"role":           s.Profile.Role,
			"research_areas": s.Profile.ResearchAreas,
			"publications":   s.Profile.Publications,
			"location":       s.Profile.Location,
			"score":          s.Score,
		})
	}
	c.JSON(http.StatusOK, out)
}

func prefOrNil[T any](p *repository.Preferences, f func(*repository.Preferences) []T) []T {
	if p == nil {
		return nil
	}
	return f(p)
}
func prefOrZero(p *repository.Preferences, f func(*repository.Preferences) int) int {
	if p == nil {
		return 0
	}
	return f(p)
}

func (h *Handler) PostLike(c *gin.Context) {
	userID, _ := c.Get("user_id")
	from := userID.(string)
	to := c.Param("toUserID")
	if to == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing toUserID"})
		return
	}
	if err := h.likes.Create(c, from, to); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	// check reciprocal
	ok, err := h.likes.Exists(c, to, from)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	if ok {
		_ = h.matches.CreateIfNotExists(c, from, to)
		// notify both users
		_ = func() error {
			b, _ := json.Marshal(gin.H{"kind": "match_created", "with": to})
			return notify.Publish(from, b)
		}()
		_ = func() error {
			b, _ := json.Marshal(gin.H{"kind": "match_created", "with": from})
			return notify.Publish(to, b)
		}()
		c.JSON(http.StatusOK, gin.H{"matched": true})
		return
	}
	// notify recipient of like
	_ = func() error {
		b, _ := json.Marshal(gin.H{"kind": "like_received", "from": from})
		return notify.Publish(to, b)
	}()
	c.JSON(http.StatusOK, gin.H{"matched": false})
}

func (h *Handler) GetMatches(c *gin.Context) {
	userID, _ := c.Get("user_id")
	uid := userID.(string)
	others, err := h.matches.ListForUser(c, uid)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"matches": others})
}
