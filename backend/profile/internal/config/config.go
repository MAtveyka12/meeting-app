package config

import (
	"fmt"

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
	Issuer   string
	Audience string
	Secret   string // HS256 shared secret for access token validation (from auth service)
}

type Config struct {
	Server ServerConfig
	DB     DatabaseConfig
	JWT    JWTConfig
}

func Load() (*Config, error) {
	v := viper.New()

	// Environment variable support
	v.SetEnvPrefix("PROFILE")
	v.AutomaticEnv()

	// Optional config file support: config.{yaml|yml|json|toml}
	v.SetConfigName("config")
	v.AddConfigPath(".")
	v.AddConfigPath("./config")
	_ = v.ReadInConfig() // ignore if not found; envs override

	// Defaults
	v.SetDefault("server.host", "0.0.0.0")
	v.SetDefault("server.port", 8081)
	v.SetDefault("server.env", "development")

	v.SetDefault("db.port", 5432)
	v.SetDefault("db.maxOpenConns", 20)
	v.SetDefault("db.maxIdleConns", 10)
	v.SetDefault("db.connMaxLifetimeSecs", 300)

	// Bind ENV aliases
	_ = v.BindEnv("server.host", "PROFILE_SERVER_HOST")
	_ = v.BindEnv("server.port", "PROFILE_SERVER_PORT")
	_ = v.BindEnv("server.env", "PROFILE_SERVER_ENV")

	_ = v.BindEnv("db.url", "PROFILE_DB_URL")
	_ = v.BindEnv("db.host", "PROFILE_DB_HOST")
	_ = v.BindEnv("db.port", "PROFILE_DB_PORT")
	_ = v.BindEnv("db.user", "PROFILE_DB_USER")
	_ = v.BindEnv("db.password", "PROFILE_DB_PASSWORD")
	_ = v.BindEnv("db.name", "PROFILE_DB_NAME")

	_ = v.BindEnv("jwt.issuer", "AUTH_JWT_ISSUER")
	_ = v.BindEnv("jwt.audience", "AUTH_JWT_AUDIENCE")
	_ = v.BindEnv("jwt.secret", "AUTH_JWT_ACCESS_SECRET")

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

	cfg.JWT = JWTConfig{
		Issuer:   v.GetString("jwt.issuer"),
		Audience: v.GetString("jwt.audience"),
		Secret:   v.GetString("jwt.secret"),
	}

	if cfg.JWT.Secret == "" {
		return nil, fmt.Errorf("missing JWT secret: set AUTH_JWT_ACCESS_SECRET")
	}

	return cfg, nil
}

func (c DatabaseConfig) EffectiveDSN() string {
	if c.URL != "" {
		return c.URL
	}
	return fmt.Sprintf("postgres://%s:%s@%s:%d/%s?sslmode=disable", c.User, c.Password, c.Host, c.Port, c.Name)
}
