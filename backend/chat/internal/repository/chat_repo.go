package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type ChatRepository struct{ pool *pgxpool.Pool }

func NewChatRepository(pool *pgxpool.Pool) *ChatRepository { return &ChatRepository{pool: pool} }

func (r *ChatRepository) CreateChat(ctx context.Context, userA, userB string) (string, error) {
	var chatID string
	// ensure idempotency: find existing chat with the same two participants
	err := r.pool.QueryRow(ctx, `
WITH existing AS (
    SELECT cp1.chat_id FROM chat_participants cp1
    JOIN chat_participants cp2 ON cp1.chat_id = cp2.chat_id
    WHERE cp1.user_id = $1 AND cp2.user_id = $2
    LIMIT 1
), created AS (
    INSERT INTO chats DEFAULT VALUES
    ON CONFLICT DO NOTHING
    RETURNING id
)
SELECT coalesce((SELECT chat_id FROM existing), (SELECT id FROM created))
`, userA, userB).Scan(&chatID)
	if err != nil {
		return "", err
	}

	// ensure participants are in the chat
	if _, err := r.pool.Exec(ctx, `INSERT INTO chat_participants (chat_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, chatID, userA); err != nil {
		return "", err
	}
	if _, err := r.pool.Exec(ctx, `INSERT INTO chat_participants (chat_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, chatID, userB); err != nil {
		return "", err
	}
	return chatID, nil
}

func (r *ChatRepository) ListChatsForUser(ctx context.Context, userID string) ([]string, error) {
	rows, err := r.pool.Query(ctx, `SELECT chat_id FROM chat_participants WHERE user_id=$1`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}

func (r *ChatRepository) GetOtherParticipant(ctx context.Context, chatID, userID string) (string, error) {
	var other string
	err := r.pool.QueryRow(ctx, `SELECT user_id FROM chat_participants WHERE chat_id=$1 AND user_id<>$2 LIMIT 1`, chatID, userID).Scan(&other)
	return other, err
}
