package migrate

import (
	"context"

	"github.com/jackc/pgx/v5"
)

func Up(ctx context.Context, tx pgx.Tx) error {
	// Minimal schema to start; extend later with indexes and constraints
	_, err := tx.Exec(ctx, `
CREATE TABLE IF NOT EXISTS profiles (
	user_id TEXT PRIMARY KEY,
	name TEXT,
	role TEXT,
	research_area TEXT,
	research_areas TEXT[],
	experience_years INT,
	education_level TEXT,
	location TEXT,
	bio TEXT,
	skills TEXT[],
	publications TEXT[],
	avatar_url TEXT,
	created_at TIMESTAMPTZ DEFAULT NOW(),
	updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_preferences (
	user_id TEXT PRIMARY KEY REFERENCES profiles(user_id) ON DELETE CASCADE,
	preferred_roles TEXT[],
	min_experience INT,
	preferred_areas TEXT[],
	preferred_institutions TEXT[],
	created_at TIMESTAMPTZ DEFAULT NOW(),
	updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
	NEW.updated_at = NOW();
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON profiles;
CREATE TRIGGER set_profiles_updated_at
	BEFORE UPDATE ON profiles
	FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS set_prefs_updated_at ON match_preferences;
CREATE TRIGGER set_prefs_updated_at
	BEFORE UPDATE ON match_preferences
	FOR EACH ROW EXECUTE FUNCTION set_updated_at();
	`)
	return err
}
