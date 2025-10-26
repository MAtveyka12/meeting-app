package db

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Pool = pgxpool.Pool

func Connect(ctx context.Context, dsn string, maxConns, maxIdle int, maxLifetimeSecs int) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, err
	}
	if maxConns > 0 {
		cfg.MaxConns = int32(maxConns)
	}
	if maxIdle > 0 {
		cfg.MinConns = int32(maxIdle)
	}
	if maxLifetimeSecs > 0 {
		cfg.MaxConnLifetime = time.Duration(maxLifetimeSecs) * time.Second
	}
	return pgxpool.NewWithConfig(ctx, cfg)
}
