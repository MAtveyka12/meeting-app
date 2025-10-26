package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Profile struct {
	UserID        string
	Role          string
	ResearchAreas []string
	Publications  []string
	Location      string
}

type Preferences struct {
	PreferredRoles        []string
	MinExperience         int
	PreferredAreas        []string
	PreferredInstitutions []string
}

type RecommendationRepository struct {
	pool *pgxpool.Pool // profile DB
}

func NewRecommendationRepository(pool *pgxpool.Pool) *RecommendationRepository {
	return &RecommendationRepository{pool: pool}
}

func (r *RecommendationRepository) GetProfile(ctx context.Context, userID string) (*Profile, error) {
	row := r.pool.QueryRow(ctx, `
SELECT user_id, role, research_areas, publications, location
FROM profiles WHERE user_id=$1`, userID)
	var p Profile
	if err := row.Scan(&p.UserID, &p.Role, &p.ResearchAreas, &p.Publications, &p.Location); err != nil {
		return nil, err
	}
	return &p, nil
}

func (r *RecommendationRepository) GetPreferences(ctx context.Context, userID string) (*Preferences, error) {
	row := r.pool.QueryRow(ctx, `
SELECT preferred_roles, min_experience, preferred_areas, preferred_institutions
FROM match_preferences WHERE user_id=$1`, userID)
	var pref Preferences
	if err := row.Scan(&pref.PreferredRoles, &pref.MinExperience, &pref.PreferredAreas, &pref.PreferredInstitutions); err != nil {
		return nil, err
	}
	return &pref, nil
}

func (r *RecommendationRepository) ListCandidates(ctx context.Context, excludeUserID string, pref *Preferences, limit int) ([]Profile, error) {
	// Basic filtering using preferences if provided
	// Roles filter
	query := `SELECT user_id, role, research_areas, publications, location FROM profiles WHERE user_id <> $1`
	args := []any{excludeUserID}
	idx := 2
	if pref != nil && len(pref.PreferredRoles) > 0 {
		query += ` AND role = ANY($` + itoa(idx) + `)`
		args = append(args, pref.PreferredRoles)
		idx++
	}
	if pref != nil && len(pref.PreferredAreas) > 0 {
		query += ` AND (research_areas && $` + itoa(idx) + `)`
		args = append(args, pref.PreferredAreas)
		idx++
	}
	if pref != nil && len(pref.PreferredInstitutions) > 0 {
		// we currently don't have institution column in profiles schema; skip strict DB filter
	}
	query += ` LIMIT $` + itoa(idx)
	args = append(args, limit)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []Profile
	for rows.Next() {
		var p Profile
		if err := rows.Scan(&p.UserID, &p.Role, &p.ResearchAreas, &p.Publications, &p.Location); err != nil {
			return nil, err
		}
		res = append(res, p)
	}
	return res, rows.Err()
}

func itoa(i int) string { return fmtInt(int64(i)) }

func fmtInt(i int64) string {
	// tiny alloc-free conversion for small ints
	if i == 0 {
		return "0"
	}
	b := [20]byte{}
	pos := len(b)
	n := i
	for n > 0 {
		pos--
		b[pos] = byte('0' + n%10)
		n /= 10
	}
	return string(b[pos:])
}
