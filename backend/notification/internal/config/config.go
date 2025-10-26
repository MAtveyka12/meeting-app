package config

import (
	"fmt"

	"github.com/spf13/viper"
)

type ServerConfig struct {
	Host string
	Port int
	Env  string
}

type DatabaseConfig struct {
	URL                 string
	Host                string
	Port                int
	User                string
	Password            string
	Name                string
	MaxOpenConns        int
	MaxIdleConns        int
	ConnMaxLifetimeSecs int
}

type RedisConfig struct {
	Addr          string
	DB            int
	Password      string
	ChannelPrefix string
}

type JWTConfig struct {
	Issuer   string
	Audience string
	Secret   string
}

type Config struct {
	Server ServerConfig
	DB     DatabaseConfig
	Redis  RedisConfig
	JWT    JWTConfig
}

func Load() (*Config, error) {
	v := viper.New()
	v.SetEnvPrefix("NOTIF")
	v.AutomaticEnv()

	v.SetConfigName("config")
	v.AddConfigPath(".")
	v.AddConfigPath("./config")
	_ = v.ReadInConfig()

	v.SetDefault("server.host", "0.0.0.0")
	v.SetDefault("server.port", 8084)
	v.SetDefault("server.env", "development")

	v.SetDefault("db.port", 5432)
	v.SetDefault("db.maxOpenConns", 20)
	v.SetDefault("db.maxIdleConns", 10)
	v.SetDefault("db.connMaxLifetimeSecs", 300)

	v.SetDefault("redis.addr", "redis:6379")
	v.SetDefault("redis.db", 0)
	v.SetDefault("redis.channelPrefix", "notifications:")

	_ = v.BindEnv("server.host", "NOTIF_SERVER_HOST")
	_ = v.BindEnv("server.port", "NOTIF_SERVER_PORT")
	_ = v.BindEnv("server.env", "NOTIF_SERVER_ENV")

	_ = v.BindEnv("db.url", "NOTIF_DB_URL")
	_ = v.BindEnv("db.host", "NOTIF_DB_HOST")
	_ = v.BindEnv("db.port", "NOTIF_DB_PORT")
	_ = v.BindEnv("db.user", "NOTIF_DB_USER")
	_ = v.BindEnv("db.password", "NOTIF_DB_PASSWORD")
	_ = v.BindEnv("db.name", "NOTIF_DB_NAME")

	_ = v.BindEnv("redis.addr", "NOTIF_REDIS_ADDR")
	_ = v.BindEnv("redis.db", "NOTIF_REDIS_DB")
	_ = v.BindEnv("redis.password", "NOTIF_REDIS_PASSWORD")
	_ = v.BindEnv("redis.channelPrefix", "NOTIF_REDIS_CHANNEL_PREFIX")

	_ = v.BindEnv("jwt.issuer", "AUTH_JWT_ISSUER")
	_ = v.BindEnv("jwt.audience", "AUTH_JWT_AUDIENCE")
	_ = v.BindEnv("jwt.secret", "AUTH_JWT_ACCESS_SECRET")

	cfg := &Config{}
	cfg.Server = ServerConfig{Host: v.GetString("server.host"), Port: v.GetInt("server.port"), Env: v.GetString("server.env")}
	cfg.DB = DatabaseConfig{
		URL: v.GetString("db.url"), Host: v.GetString("db.host"), Port: v.GetInt("db.port"),
		User: v.GetString("db.user"), Password: v.GetString("db.password"), Name: v.GetString("db.name"),
		MaxOpenConns: v.GetInt("db.maxOpenConns"), MaxIdleConns: v.GetInt("db.maxIdleConns"), ConnMaxLifetimeSecs: v.GetInt("db.connMaxLifetimeSecs"),
	}
	cfg.Redis = RedisConfig{Addr: v.GetString("redis.addr"), DB: v.GetInt("redis.db"), Password: v.GetString("redis.password"), ChannelPrefix: v.GetString("redis.channelPrefix")}
	cfg.JWT = JWTConfig{Issuer: v.GetString("jwt.issuer"), Audience: v.GetString("jwt.audience"), Secret: v.GetString("jwt.secret")}

	if cfg.JWT.Secret == "" {
		return nil, fmt.Errorf("missing JWT secret: set AUTH_JWT_ACCESS_SECRET")
	}
	return cfg, nil
}

func (c DatabaseConfig) EffectiveDSN() string {
	if c.URL != "" {
		return c.URL
	}
	if c.Host == "" {
		return ""
	}
	return fmt.Sprintf("postgres://%s:%s@%s:%d/%s?sslmode=disable", c.User, c.Password, c.Host, c.Port, c.Name)
}
