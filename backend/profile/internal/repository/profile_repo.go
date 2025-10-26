package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/meetingapp/profile/internal/domain"
)

type ProfileRepository struct {
	pool *pgxpool.Pool
}

func NewProfileRepository(pool *pgxpool.Pool) *ProfileRepository {
	return &ProfileRepository{pool: pool}
}

func (r *ProfileRepository) Upsert(ctx context.Context, p *domain.Profile) error {
	_, err := r.pool.Exec(ctx, `
INSERT INTO profiles (user_id, name, role, research_area, research_areas, experience_years, education_level, location, bio, skills, publications, avatar_url)
VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
ON CONFLICT (user_id) DO UPDATE SET
	name=EXCLUDED.name,
	role=EXCLUDED.role,
	research_area=EXCLUDED.research_area,
	research_areas=EXCLUDED.research_areas,
	experience_years=EXCLUDED.experience_years,
	education_level=EXCLUDED.education_level,
	location=EXCLUDED.location,
	bio=EXCLUDED.bio,
	skills=EXCLUDED.skills,
	publications=EXCLUDED.publications,
	avatar_url=EXCLUDED.avatar_url`,
		p.UserID, p.Name, p.Role, p.ResearchArea, p.ResearchAreas, p.ExperienceYears, p.EducationLevel, p.Location, p.Bio, p.Skills, p.Publications, p.AvatarURL,
	)
	return err
}

func (r *ProfileRepository) GetByUserID(ctx context.Context, userID string) (*domain.Profile, error) {
	row := r.pool.QueryRow(ctx, `SELECT user_id, name, role, research_area, research_areas, experience_years, education_level, location, bio, skills, publications, avatar_url, created_at, updated_at FROM profiles WHERE user_id=$1`, userID)
	var p domain.Profile
	if err := row.Scan(&p.UserID, &p.Name, &p.Role, &p.ResearchArea, &p.ResearchAreas, &p.ExperienceYears, &p.EducationLevel, &p.Location, &p.Bio, &p.Skills, &p.Publications, &p.AvatarURL, &p.CreatedAt, &p.UpdatedAt); err != nil {
		return nil, err
	}
	return &p, nil
}
