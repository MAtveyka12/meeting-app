package service

import "strings"

type Candidate struct {
	UserID        string
	Role          string
	ResearchAreas []string
	Publications  []string
	Location      string
}

type Preferences struct {
	PreferredRoles        []string
	MinExperience         int
	PreferredAreas        []string
	PreferredInstitutions []string
}

// Score computes compatibility according to provided weights.
func Score(me Candidate, pref Preferences, other Candidate) float64 {
	var score float64
	// Interests (0.3)
	if me.ResearchAreas != nil && other.ResearchAreas != nil && len(me.ResearchAreas) > 0 && len(other.ResearchAreas) > 0 {
		common := intersectCount(stringsSliceToSet(me.ResearchAreas), other.ResearchAreas)
		total := maxInt(len(me.ResearchAreas), len(other.ResearchAreas))
		if total > 0 {
			score += 0.3 * float64(common) / float64(total)
		}
	}
	// Institution match (0.15) — using Location as proxy for institution presence
	// If exact institution column appears later, replace accordingly
	if strings.EqualFold(me.Location, other.Location) && me.Location != "" {
		score += 0.15
	}
	// Department match (0.15) — not present; skipping or could reuse ResearchArea as proxy
	// Experience (0.2): publication count heuristic
	mePubs := len(me.Publications)
	otherPubs := len(other.Publications)
	if strings.EqualFold(me.Role, "student") {
		// student -> supervisor with more pubs (cap at 10)
		capVal := minInt(otherPubs, 10)
		score += 0.2 * float64(capVal) / 10.0
	} else if strings.EqualFold(me.Role, "supervisor") {
		// supervisor -> student with some pubs (cap at 5)
		capVal := minInt(otherPubs, 5)
		score += 0.2 * float64(capVal) / 5.0
	}
	// Publications overlap (0.1)
	if me.Publications != nil && other.Publications != nil && mePubs > 0 && otherPubs > 0 {
		common := intersectCount(stringsSliceToSet(me.Publications), other.Publications)
		total := maxInt(mePubs, otherPubs)
		if total > 0 {
			score += 0.1 * float64(common) / float64(total)
		}
	}
	// Location bonus (0.1) — reuse institution proxy again
	if strings.EqualFold(me.Location, other.Location) && me.Location != "" {
		score += 0.1
	}
	return score
}

func stringsSliceToSet(in []string) map[string]struct{} {
	s := make(map[string]struct{}, len(in))
	for _, v := range in {
		s[strings.ToLower(strings.TrimSpace(v))] = struct{}{}
	}
	return s
}

func intersectCount(set map[string]struct{}, arr []string) int {
	var c int
	for _, v := range arr {
		if _, ok := set[strings.ToLower(strings.TrimSpace(v))]; ok {
			c++
		}
	}
	return c
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}
