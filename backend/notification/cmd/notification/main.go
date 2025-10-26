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

	"github.com/meetingapp/notification/internal/config"
	"github.com/meetingapp/notification/internal/db"
	apihandlers "github.com/meetingapp/notification/internal/http"
	"github.com/meetingapp/notification/internal/logger"
	"github.com/meetingapp/notification/internal/migrate"
	"github.com/meetingapp/notification/internal/realtime"
	"github.com/meetingapp/notification/internal/repository"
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

	rdb := db.ConnectRedis(cfg)
	defer func() { _ = rdb.Close() }()

	repo := repository.NewNotificationRepository(pool)
	hub := realtime.NewHub(rdb)
	go hub.Run()

	h := apihandlers.NewHandler(cfg, hub, repo)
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
