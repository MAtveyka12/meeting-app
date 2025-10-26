package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/meetingapp/profile/internal/domain"
)

type PreferencesRepository struct {
	pool *pgxpool.Pool
}

func NewPreferencesRepository(pool *pgxpool.Pool) *PreferencesRepository {
	return &PreferencesRepository{pool: pool}
}

func (r *PreferencesRepository) Upsert(ctx context.Context, m *domain.MatchPreferences) error {
	_, err := r.pool.Exec(ctx, `
INSERT INTO match_preferences (user_id, preferred_roles, min_experience, preferred_areas, preferred_institutions)
VALUES ($1,$2,$3,$4,$5)
ON CONFLICT (user_id) DO UPDATE SET
	preferred_roles=EXCLUDED.preferred_roles,
	min_experience=EXCLUDED.min_experience,
	preferred_areas=EXCLUDED.preferred_areas,
	preferred_institutions=EXCLUDED.preferred_institutions`,
		m.UserID, m.PreferredRoles, m.MinExperience, m.PreferredAreas, m.PreferredInstitutions,
	)
	return err
}

func (r *PreferencesRepository) GetByUserID(ctx context.Context, userID string) (*domain.MatchPreferences, error) {
	row := r.pool.QueryRow(ctx, `SELECT user_id, preferred_roles, min_experience, preferred_areas, preferred_institutions, created_at, updated_at FROM match_preferences WHERE user_id=$1`, userID)
	var m domain.MatchPreferences
	if err := row.Scan(&m.UserID, &m.PreferredRoles, &m.MinExperience, &m.PreferredAreas, &m.PreferredInstitutions, &m.CreatedAt, &m.UpdatedAt); err != nil {
		return nil, err
	}
	return &m, nil
}
