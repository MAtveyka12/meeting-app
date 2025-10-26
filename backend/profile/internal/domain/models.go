package domain

import "time"

type Profile struct {
	UserID          string    `json:"user_id"`
	Name            string    `json:"name"`
	Role            string    `json:"role"`
	ResearchArea    string    `json:"research_area"`
	ResearchAreas   []string  `json:"research_areas"`
	ExperienceYears int       `json:"experience_years"`
	EducationLevel  string    `json:"education_level"`
	Location        string    `json:"location"`
	Bio             string    `json:"bio"`
	Skills          []string  `json:"skills"`
	Publications    []string  `json:"publications"`
	AvatarURL       string    `json:"avatar_url"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type MatchPreferences struct {
	UserID                string    `json:"user_id"`
	PreferredRoles        []string  `json:"preferred_roles"`
	MinExperience         int       `json:"min_experience"`
	PreferredAreas        []string  `json:"preferred_areas"`
	PreferredInstitutions []string  `json:"preferred_institutions"`
	CreatedAt             time.Time `json:"created_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}
