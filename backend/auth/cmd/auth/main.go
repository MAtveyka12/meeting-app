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

	"github.com/meetingapp/auth/internal/config"
	"github.com/meetingapp/auth/internal/db"
	apihandlers "github.com/meetingapp/auth/internal/http"
	"github.com/meetingapp/auth/internal/logger"
	"github.com/meetingapp/auth/internal/migrate"
	"github.com/meetingapp/auth/internal/repository"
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
	pool, err := db.Connect(ctx, cfg.DB.EffectiveDSN(), cfg.DB.MaxOpenConns, cfg.DB.MaxIdleConns, cfg.DB.ConnMaxLifetimeSecs)
	if err != nil {
		log.Fatal("db connect failed", zap.Error(err))
	}
	defer pool.Close()

	// wait for database readiness (compose startup)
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

	// run migrations in a tx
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

	users := repository.NewUserRepository(pool)
	refresh := repository.NewRefreshRepository(pool)
	h := apihandlers.NewHandler(cfg, users, refresh)

	r := gin.New()
	r.Use(gin.Recovery())
	r.GET("/healthz", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })
	apihandlers.RegisterRoutes(r, h)

	addr := fmt.Sprintf("%s:%d", cfg.Server.Host, cfg.Server.Port)
	srv := &http.Server{Addr: addr, Handler: r, ReadHeaderTimeout: 5 * time.Second}

	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("server failed", zap.Error(err))
		}
	}()

	// graceful shutdown
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop
	ctxShutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctxShutdown)
}

// zap is imported for structured logging
