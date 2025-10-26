package http

import (
	"github.com/meetingapp/notification/internal/config"
	"github.com/meetingapp/notification/internal/security"
)

func parseJWT(token string, cfg *config.Config) (interface{}, map[string]interface{}, error) {
	t, claims, err := security.ParseAndValidateAccess(token, cfg.JWT.Secret, cfg.JWT.Audience, cfg.JWT.Issuer)
	return t, claims, err
}
