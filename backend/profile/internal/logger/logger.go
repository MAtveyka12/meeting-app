package logger

import (
	"os"

	"go.uber.org/zap"
	"go.uber.org/zap/zapcore"
)

func New(env string) (*zap.Logger, error) {
	if env == "production" {
		cfg := zap.NewProductionConfig()
		cfg.EncoderConfig.TimeKey = "ts"
		cfg.EncoderConfig.EncodeTime = zapcore.ISO8601TimeEncoder
		return cfg.Build()
	}
	// development / test
	cfg := zap.NewDevelopmentConfig()
	cfg.EncoderConfig.EncodeLevel = zapcore.CapitalColorLevelEncoder
	cfg.OutputPaths = []string{"stdout"}
	cfg.ErrorOutputPaths = []string{"stderr"}
	return cfg.Build(zap.AddCaller(), zap.AddCallerSkip(1))
}

func ReplaceGlobals(l *zap.Logger) func() {
	zap.ReplaceGlobals(l)
	return func() {
		_ = l.Sync()
	}
}

func Must(l *zap.Logger, err error) *zap.Logger {
	if err != nil {
		panic(err)
	}
	return l
}

func InitFromEnv() (*zap.Logger, func()) {
	env := os.Getenv("PROFILE_SERVER_ENV")
	if env == "" {
		env = "development"
	}
	l := Must(New(env))
	unregister := ReplaceGlobals(l)
	return l, unregister
}
