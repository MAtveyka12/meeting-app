package security

import (
	"errors"

	"github.com/golang-jwt/jwt/v5"
)

type Claims = jwt.MapClaims

func ParseAndValidateAccess(tokenStr, secret, expectedAudience, expectedIssuer string) (*jwt.Token, Claims, error) {
	token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
		return []byte(secret), nil
	}, jwt.WithAudience(expectedAudience), jwt.WithIssuer(expectedIssuer))
	if err != nil {
		return nil, nil, err
	}
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid {
		return nil, nil, jwt.ErrTokenInvalidClaims
	}
	if _, ok := claims["sub"].(string); !ok {
		return nil, nil, errors.New("missing sub claim")
	}
	return token, claims, nil
}
