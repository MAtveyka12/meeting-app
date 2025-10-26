package repository

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type RefreshToken struct {
	ID         string
	UserID     string
	SecretHash string
	IssuedAt   time.Time
	ExpiresAt  time.Time
	Revoked    bool
}

type RefreshRepository interface {
	Create(ctx context.Context, t *RefreshToken) error
	RevokeByID(ctx context.Context, id string) error
	FindActiveByUserAndHash(ctx context.Context, userID, secretHash string) (*RefreshToken, error)
}

type refreshRepo struct{ pool *pgxpool.Pool }

func NewRefreshRepository(pool *pgxpool.Pool) RefreshRepository { return &refreshRepo{pool: pool} }

func (r *refreshRepo) Create(ctx context.Context, t *RefreshToken) error {
	row := r.pool.QueryRow(ctx, `
		insert into refresh_tokens (user_id, secret_hash, issued_at, expires_at)
		values ($1, $2, $3, $4)
		returning id
	`, t.UserID, t.SecretHash, t.IssuedAt, t.ExpiresAt)
	return row.Scan(&t.ID)
}

func (r *refreshRepo) RevokeByID(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx, `update refresh_tokens set revoked=true where id=$1`, id)
	return err
}

func (r *refreshRepo) FindActiveByUserAndHash(ctx context.Context, userID, secretHash string) (*RefreshToken, error) {
	row := r.pool.QueryRow(ctx, `
		select id, user_id, secret_hash, issued_at, expires_at, revoked
		from refresh_tokens
		where user_id=$1 and secret_hash=$2 and revoked=false and expires_at>now()
	`, userID, secretHash)
	t := &RefreshToken{}
	if err := row.Scan(&t.ID, &t.UserID, &t.SecretHash, &t.IssuedAt, &t.ExpiresAt, &t.Revoked); err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	return t, nil
}
