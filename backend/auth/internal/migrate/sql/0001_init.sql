create extension if not exists "uuid-ossp";

create table if not exists users (
	id uuid primary key default uuid_generate_v4(),
	email text not null unique,
	password_hash text not null,
	role text not null check (role in ('student','supervisor','admin')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists refresh_tokens (
	id uuid primary key default uuid_generate_v4(),
	user_id uuid not null references users(id) on delete cascade,
	secret_hash text not null,
	issued_at timestamptz not null default now(),
	expires_at timestamptz not null,
	revoked boolean not null default false
);

create index if not exists idx_refresh_tokens_user_id on refresh_tokens(user_id);


