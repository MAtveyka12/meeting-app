package config

import (
	"fmt"
	"time"

	"github.com/spf13/viper"
)

type ServerConfig struct {
	Host string
	Port int
	Env  string // development|production|test
}

type DatabaseConfig struct {
	URL                 string // full DSN, if provided takes precedence
	Host                string
	Port                int
	User                string
	Password            string
	Name                string
	MaxOpenConns        int
	MaxIdleConns        int
	ConnMaxLifetimeSecs int
}

type JWTConfig struct {
	AccessTokenTTL     time.Duration
	RefreshTokenTTL    time.Duration
	Issuer             string
	Audience           string
	AccessTokenSecret  string
	RefreshTokenSecret string
}

type Argon2Config struct {
	Time       uint32
	MemoryKB   uint32
	Threads    uint8
	SaltLength uint32
	KeyLength  uint32
}

type Config struct {
	Server ServerConfig
	DB     DatabaseConfig
	JWT    JWTConfig
	Argon2 Argon2Config
}

func Load() (*Config, error) {
	v := viper.New()

	// Environment variable support
	v.SetEnvPrefix("AUTH")
	v.AutomaticEnv()

	// Optional config file support: config.{yaml|yml|json|toml}
	v.SetConfigName("config")
	v.AddConfigPath(".")
	v.AddConfigPath("./config")
	_ = v.ReadInConfig() // ignore if not found; envs override

	// Defaults
	v.SetDefault("server.host", "0.0.0.0")
	v.SetDefault("server.port", 8080)
	v.SetDefault("server.env", "development")

	v.SetDefault("db.port", 5432)
	v.SetDefault("db.maxOpenConns", 20)
	v.SetDefault("db.maxIdleConns", 10)
	v.SetDefault("db.connMaxLifetimeSecs", 300)

	v.SetDefault("jwt.accessTokenTTL", "15m")
	v.SetDefault("jwt.refreshTokenTTL", "720h") // 30 days
	v.SetDefault("jwt.issuer", "meetingapp-auth")
	v.SetDefault("jwt.audience", "meetingapp-clients")

	v.SetDefault("argon2.time", 1)
	v.SetDefault("argon2.memoryKB", 64*1024) // 64MB
	v.SetDefault("argon2.threads", 4)
	v.SetDefault("argon2.saltLength", 16)
	v.SetDefault("argon2.keyLength", 32)

	// Bind ENV aliases
	_ = v.BindEnv("server.host", "AUTH_SERVER_HOST")
	_ = v.BindEnv("server.port", "AUTH_SERVER_PORT")
	_ = v.BindEnv("server.env", "AUTH_SERVER_ENV")

	_ = v.BindEnv("db.url", "AUTH_DB_URL")
	_ = v.BindEnv("db.host", "AUTH_DB_HOST")
	_ = v.BindEnv("db.port", "AUTH_DB_PORT")
	_ = v.BindEnv("db.user", "AUTH_DB_USER")
	_ = v.BindEnv("db.password", "AUTH_DB_PASSWORD")
	_ = v.BindEnv("db.name", "AUTH_DB_NAME")

	_ = v.BindEnv("jwt.accessTokenTTL", "AUTH_JWT_ACCESS_TTL")
	_ = v.BindEnv("jwt.refreshTokenTTL", "AUTH_JWT_REFRESH_TTL")
	_ = v.BindEnv("jwt.issuer", "AUTH_JWT_ISSUER")
	_ = v.BindEnv("jwt.audience", "AUTH_JWT_AUDIENCE")
	_ = v.BindEnv("jwt.accessTokenSecret", "AUTH_JWT_ACCESS_SECRET")
	_ = v.BindEnv("jwt.refreshTokenSecret", "AUTH_JWT_REFRESH_SECRET")

	cfg := &Config{}

	cfg.Server.Host = v.GetString("server.host")
	cfg.Server.Port = v.GetInt("server.port")
	cfg.Server.Env = v.GetString("server.env")

	cfg.DB.URL = v.GetString("db.url")
	cfg.DB.Host = v.GetString("db.host")
	cfg.DB.Port = v.GetInt("db.port")
	cfg.DB.User = v.GetString("db.user")
	cfg.DB.Password = v.GetString("db.password")
	cfg.DB.Name = v.GetString("db.name")
	cfg.DB.MaxOpenConns = v.GetInt("db.maxOpenConns")
	cfg.DB.MaxIdleConns = v.GetInt("db.maxIdleConns")
	cfg.DB.ConnMaxLifetimeSecs = v.GetInt("db.connMaxLifetimeSecs")

	accessTTL := v.GetDuration("jwt.accessTokenTTL")
	refreshTTL := v.GetDuration("jwt.refreshTokenTTL")
	cfg.JWT = JWTConfig{
		AccessTokenTTL:     accessTTL,
		RefreshTokenTTL:    refreshTTL,
		Issuer:             v.GetString("jwt.issuer"),
		Audience:           v.GetString("jwt.audience"),
		AccessTokenSecret:  v.GetString("jwt.accessTokenSecret"),
		RefreshTokenSecret: v.GetString("jwt.refreshTokenSecret"),
	}

	cfg.Argon2 = Argon2Config{
		Time:       uint32(v.GetInt("argon2.time")),
		MemoryKB:   uint32(v.GetInt("argon2.memoryKB")),
		Threads:    uint8(v.GetInt("argon2.threads")),
		SaltLength: uint32(v.GetInt("argon2.saltLength")),
		KeyLength:  uint32(v.GetInt("argon2.keyLength")),
	}

	if cfg.JWT.AccessTokenSecret == "" || cfg.JWT.RefreshTokenSecret == "" {
		return nil, fmt.Errorf("missing JWT secrets: set AUTH_JWT_ACCESS_SECRET and AUTH_JWT_REFRESH_SECRET")
	}

	return cfg, nil
}

func (c DatabaseConfig) EffectiveDSN() string {
	if c.URL != "" {
		return c.URL
	}
	return fmt.Sprintf("postgres://%s:%s@%s:%d/%s?sslmode=disable", c.User, c.Password, c.Host, c.Port, c.Name)
}
