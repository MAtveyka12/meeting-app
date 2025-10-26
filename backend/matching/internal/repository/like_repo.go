package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type LikeRepository struct{ pool *pgxpool.Pool }

func NewLikeRepository(pool *pgxpool.Pool) *LikeRepository { return &LikeRepository{pool: pool} }

func (r *LikeRepository) Create(ctx context.Context, fromUser, toUser string) error {
	_, err := r.pool.Exec(ctx, `INSERT INTO likes (from_user, to_user) VALUES ($1,$2) ON CONFLICT DO NOTHING`, fromUser, toUser)
	return err
}

func (r *LikeRepository) Exists(ctx context.Context, fromUser, toUser string) (bool, error) {
	var ok bool
	err := r.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM likes WHERE from_user=$1 AND to_user=$2)`, fromUser, toUser).Scan(&ok)
	return ok, err
}
