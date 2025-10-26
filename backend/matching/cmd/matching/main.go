package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"go.uber.org/zap"

	"github.com/meetingapp/matching/internal/config"
	"github.com/meetingapp/matching/internal/db"
	apihandlers "github.com/meetingapp/matching/internal/http"
	"github.com/meetingapp/matching/internal/logger"
	"github.com/meetingapp/matching/internal/migrate"
	"github.com/meetingapp/matching/internal/repository"
)

func main() {
	log, cleanup := logger.InitFromEnv()
	defer cleanup()

	cfg, err := config.Load()
	if err != nil {
		log.Fatal("failed to load config", zap.Error(err))
	}

	if cfg.Server.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	ctx := context.Background()

	// Connect own DB
	pool, err := db.Connect(ctx, cfg.DB.EffectiveDSN(), cfg.DB.MaxOpenConns, cfg.DB.MaxIdleConns, cfg.DB.ConnMaxLifetimeSecs)
	if err != nil {
		log.Fatal("db connect failed", zap.Error(err))
	}
	defer pool.Close()

	// Optional: connect to profile DB (read-only for recommendations)
	var profilePool = pool
	if dsn := cfg.ProfileDB.EffectiveDSN(); dsn != "" && dsn != cfg.DB.EffectiveDSN() {
		pp, err := db.Connect(ctx, dsn, cfg.ProfileDB.MaxOpenConns, cfg.ProfileDB.MaxIdleConns, cfg.ProfileDB.ConnMaxLifetimeSecs)
		if err != nil {
			log.Fatal("profile db connect failed", zap.Error(err))
		}
		profilePool = pp
		defer profilePool.Close()
	}

	// Wait DB
	readyCtx, cancelReady := context.WithTimeout(ctx, 30*time.Second)
	defer cancelReady()
	for {
		if err := pool.Ping(readyCtx); err == nil {
			break
		}
		select {
		case <-time.After(time.Second):
			continue
		case <-readyCtx.Done():
			log.Fatal("db not ready within timeout", zap.Error(readyCtx.Err()))
		}
	}

	// run migrations
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		log.Fatal("migration tx open failed", zap.Error(err))
	}
	if err := migrate.Up(ctx, tx); err != nil {
		_ = tx.Rollback(ctx)
		log.Fatal("migrate up failed", zap.Error(err))
	}
	if err := tx.Commit(ctx); err != nil {
		log.Fatal("migrate commit failed", zap.Error(err))
	}

	recs := repository.NewRecommendationRepository(profilePool)
	likes := repository.NewLikeRepository(pool)
	matches := repository.NewMatchRepository(pool)

	h := apihandlers.NewHandler(cfg, recs, likes, matches)

	r := gin.New()
	r.Use(gin.Recovery())
	apihandlers.RegisterRoutes(r, h)

	addr := fmt.Sprintf("%s:%d", cfg.Server.Host, cfg.Server.Port)
	srv := &http.Server{Addr: addr, Handler: r, ReadHeaderTimeout: 5 * time.Second}

	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("server failed", zap.Error(err))
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop
	ctxShutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctxShutdown)
}
