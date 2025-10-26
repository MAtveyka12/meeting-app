package security

import (
	"crypto/rand"
	"encoding/base64"
	"errors"
	"fmt"
	"strconv"
	"strings"

	"golang.org/x/crypto/argon2"
)

type Argon2Params struct {
	Time       uint32
	MemoryKB   uint32
	Threads    uint8
	SaltLength uint32
	KeyLength  uint32
}

func HashPassword(plain string, p Argon2Params) (string, error) {
	salt := make([]byte, p.SaltLength)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key := argon2.IDKey([]byte(plain), salt, p.Time, p.MemoryKB, p.Threads, p.KeyLength)
	return fmt.Sprintf("$argon2id$v=19$t=%d,m=%d,p=%d$%s$%s", p.Time, p.MemoryKB, p.Threads, base64.RawStdEncoding.EncodeToString(salt), base64.RawStdEncoding.EncodeToString(key)), nil
}

func VerifyPassword(plain, encoded string) bool {
	t, m, p, salt, key, err := parseArgon2ID(encoded)
	if err != nil {
		return false
	}
	calc := argon2.IDKey([]byte(plain), salt, t, m, p, uint32(len(key)))
	if len(calc) != len(key) {
		return false
	}
	var diff byte
	for i := range calc {
		diff |= calc[i] ^ key[i]
	}
	return diff == 0
}

func parseArgon2ID(encoded string) (time uint32, memoryKB uint32, threads uint8, salt []byte, key []byte, err error) {
	// Format: $argon2id$v=19$t=1,m=65536,p=4$<salt_b64>$<key_b64>
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return 0, 0, 0, nil, nil, errors.New("invalid format")
	}
	// parts[2] = v=19
	if !strings.HasPrefix(parts[2], "v=") {
		return 0, 0, 0, nil, nil, errors.New("missing version")
	}
	if parts[2] != "v=19" {
		return 0, 0, 0, nil, nil, errors.New("unsupported version")
	}
	// parts[3] = t=..,m=..,p=..
	params := strings.Split(parts[3], ",")
	if len(params) != 3 {
		return 0, 0, 0, nil, nil, errors.New("invalid params")
	}
	var tVal, mVal, pVal int
	for _, param := range params {
		kv := strings.SplitN(param, "=", 2)
		if len(kv) != 2 {
			return 0, 0, 0, nil, nil, errors.New("invalid kv")
		}
		switch kv[0] {
		case "t":
			v, e := strconv.Atoi(kv[1])
			if e != nil {
				return 0, 0, 0, nil, nil, e
			}
			tVal = v
		case "m":
			v, e := strconv.Atoi(kv[1])
			if e != nil {
				return 0, 0, 0, nil, nil, e
			}
			mVal = v
		case "p":
			v, e := strconv.Atoi(kv[1])
			if e != nil {
				return 0, 0, 0, nil, nil, e
			}
			pVal = v
		default:
			return 0, 0, 0, nil, nil, errors.New("unknown param")
		}
	}
	saltBytes, e := base64.RawStdEncoding.DecodeString(parts[4])
	if e != nil {
		return 0, 0, 0, nil, nil, e
	}
	keyBytes, e := base64.RawStdEncoding.DecodeString(parts[5])
	if e != nil {
		return 0, 0, 0, nil, nil, e
	}
	return uint32(tVal), uint32(mVal), uint8(pVal), saltBytes, keyBytes, nil
}
