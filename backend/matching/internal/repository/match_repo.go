package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type MatchRepository struct{ pool *pgxpool.Pool }

func NewMatchRepository(pool *pgxpool.Pool) *MatchRepository { return &MatchRepository{pool: pool} }

func (r *MatchRepository) CreateIfNotExists(ctx context.Context, a, b string) error {
	if a > b {
		a, b = b, a
	}
	_, err := r.pool.Exec(ctx, `INSERT INTO matches (user_a, user_b) VALUES ($1,$2) ON CONFLICT DO NOTHING`, a, b)
	return err
}

func (r *MatchRepository) ListForUser(ctx context.Context, userID string) ([]string, error) {
	rows, err := r.pool.Query(ctx, `SELECT CASE WHEN user_a=$1 THEN user_b ELSE user_a END as other FROM matches WHERE user_a=$1 OR user_b=$1`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []string
	for rows.Next() {
		var other string
		if err := rows.Scan(&other); err != nil {
			return nil, err
		}
		res = append(res, other)
	}
	return res, rows.Err()
}
