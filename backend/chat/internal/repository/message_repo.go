package repository

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Message struct {
	ID        string
	ChatID    string
	SenderID  string
	Body      string
	CreatedAt string
}

type MessageRepository struct{ pool *pgxpool.Pool }

func NewMessageRepository(pool *pgxpool.Pool) *MessageRepository {
	return &MessageRepository{pool: pool}
}

func (r *MessageRepository) Send(ctx context.Context, chatID, senderID, body string) error {
	_, err := r.pool.Exec(ctx, `INSERT INTO messages (chat_id, sender_id, body) VALUES ($1,$2,$3)`, chatID, senderID, body)
	return err
}

func (r *MessageRepository) List(ctx context.Context, chatID string, limit int, before string) ([]Message, error) {
	var rows pgx.Rows
	var err error
	if before != "" {
		rows, err = r.pool.Query(ctx, `SELECT id, chat_id, sender_id, body, created_at::text FROM messages WHERE chat_id=$1 AND created_at < $2 ORDER BY created_at DESC LIMIT $3`, chatID, before, limit)
	} else {
		rows, err = r.pool.Query(ctx, `SELECT id, chat_id, sender_id, body, created_at::text FROM messages WHERE chat_id=$1 ORDER BY created_at DESC LIMIT $2`, chatID, limit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Message
	for rows.Next() {
		var m Message
		if err := rows.Scan(&m.ID, &m.ChatID, &m.SenderID, &m.Body, &m.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}
