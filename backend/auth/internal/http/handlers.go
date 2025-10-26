package http

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/meetingapp/auth/internal/config"
	"github.com/meetingapp/auth/internal/domain"
	"github.com/meetingapp/auth/internal/repository"
	"github.com/meetingapp/auth/internal/security"
	"go.uber.org/zap"
)

type Handler struct {
	cfg     *config.Config
	users   repository.UserRepository
	refresh repository.RefreshRepository
	argon2  security.Argon2Params
}

func NewHandler(cfg *config.Config, users repository.UserRepository, refresh repository.RefreshRepository) *Handler {
	return &Handler{
		cfg:     cfg,
		users:   users,
		refresh: refresh,
		argon2: security.Argon2Params{
			Time:       cfg.Argon2.Time,
			MemoryKB:   cfg.Argon2.MemoryKB,
			Threads:    cfg.Argon2.Threads,
			SaltLength: cfg.Argon2.SaltLength,
			KeyLength:  cfg.Argon2.KeyLength,
		},
	}
}

type registerRequest struct {
	Email    string      `json:"email" binding:"required,email"`
	Password string      `json:"password" binding:"required,min=8"`
	Role     domain.Role `json:"role" binding:"required,oneof=student supervisor admin"`
}

type authResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
}

func (h *Handler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	existing, err := h.users.GetByEmail(c, email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	if existing != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "email already in use"})
		return
	}
	hash, err := security.HashPassword(req.Password, h.argon2)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "hash error"})
		return
	}
	u := &domain.User{Email: email, PasswordHash: hash, Role: req.Role}
	if err := h.users.Create(c, u); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}

	access, err := security.IssueAccessToken(u.ID, string(u.Role), h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.AccessTokenSecret, h.cfg.JWT.AccessTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}
	refresh, err := security.IssueRefreshToken(u.ID, h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.RefreshTokenSecret, h.cfg.JWT.RefreshTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}

	if err := h.saveRefresh(c, u.ID, refresh); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusCreated, authResponse{AccessToken: access, RefreshToken: refresh})
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	normalizedEmail := strings.ToLower(strings.TrimSpace(req.Email))
	u, err := h.users.GetByEmail(c, normalizedEmail)
	if err != nil || u == nil {
		zap.L().Debug("login user not found", zap.String("email", normalizedEmail), zap.Error(err))
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}
	if !security.VerifyPassword(req.Password, u.PasswordHash) {
		zap.L().Debug("login password mismatch", zap.String("user_id", u.ID))
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}
	access, err := security.IssueAccessToken(u.ID, string(u.Role), h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.AccessTokenSecret, h.cfg.JWT.AccessTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}
	refresh, err := security.IssueRefreshToken(u.ID, h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.RefreshTokenSecret, h.cfg.JWT.RefreshTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}
	if err := h.saveRefresh(c, u.ID, refresh); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, authResponse{AccessToken: access, RefreshToken: refresh})
}

type refreshRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

func (h *Handler) Refresh(c *gin.Context) {
	var req refreshRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	_, claims, err := security.ParseAndValidate(req.RefreshToken, h.cfg.JWT.RefreshTokenSecret, h.cfg.JWT.Audience, h.cfg.JWT.Issuer)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}
	userID, _ := claims["sub"].(string)
	// rotation: revoke old token record and issue new
	secretHash := sha256Hex(req.RefreshToken)
	rec, err := h.refresh.FindActiveByUserAndHash(c, userID, secretHash)
	if err != nil || rec == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}
	_ = h.refresh.RevokeByID(c, rec.ID)

	u, err := h.users.GetByID(c, userID)
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user"})
		return
	}
	access, err := security.IssueAccessToken(u.ID, string(u.Role), h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.AccessTokenSecret, h.cfg.JWT.AccessTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}
	newRefresh, err := security.IssueRefreshToken(u.ID, h.cfg.JWT.Issuer, h.cfg.JWT.Audience, h.cfg.JWT.RefreshTokenSecret, h.cfg.JWT.RefreshTokenTTL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "token error"})
		return
	}
	if err := h.saveRefresh(c, u.ID, newRefresh); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, authResponse{AccessToken: access, RefreshToken: newRefresh})
}

func (h *Handler) Logout(c *gin.Context) {
	// Accept refresh token from JSON body or Authorization: Bearer <token>
	var req refreshRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.RefreshToken == "" {
		// try Authorization header
		authz := c.GetHeader("Authorization")
		const prefix = "Bearer "
		if strings.HasPrefix(authz, prefix) {
			req.RefreshToken = strings.TrimSpace(strings.TrimPrefix(authz, prefix))
		}
		if req.RefreshToken == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "missing refresh_token in body or Authorization header"})
			return
		}
	}
	_, claims, err := security.ParseAndValidate(req.RefreshToken, h.cfg.JWT.RefreshTokenSecret, h.cfg.JWT.Audience, h.cfg.JWT.Issuer)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}
	userID, _ := claims["sub"].(string)
	rec, err := h.refresh.FindActiveByUserAndHash(c, userID, sha256Hex(req.RefreshToken))
	if err == nil && rec != nil {
		_ = h.refresh.RevokeByID(c, rec.ID)
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) saveRefresh(ctx context.Context, userID, token string) error {
	// store only hash of refresh token to mitigate leakage
	secretHash := sha256Hex(token)
	return h.refresh.Create(ctx, &repository.RefreshToken{
		UserID:     userID,
		SecretHash: secretHash,
		IssuedAt:   time.Now(),
		ExpiresAt:  time.Now().Add(h.cfg.JWT.RefreshTokenTTL),
	})
}

func sha256Hex(s string) string {
	sum := sha256.Sum256([]byte(s))
	return hex.EncodeToString(sum[:])
}
