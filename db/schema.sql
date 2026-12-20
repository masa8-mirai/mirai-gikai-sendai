-- みらい議会＠仙台市 Neonスキーマ（Postgres）
-- NeonのSQL Editorにそのまま貼って実行できる。何度実行しても壊れない。
create table if not exists sessions (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  start_date date,
  end_date date,
  note text,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists bills (
  id bigint generated always as identity primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  number text not null,
  title text not null,
  category text,
  result text,
  summary_easy text,
  summary_hard text,
  source_url text,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  unique (session_id, number)
);
create table if not exists questions (
  id bigint generated always as identity primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  member text not null,
  faction text,
  type text,
  asked_on date,
  items jsonb not null default '[]'::jsonb,
  source_url text,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  unique (session_id, member, type)
);
create index if not exists bills_session_idx on bills(session_id, sort_order);
create index if not exists questions_session_idx on questions(session_id, sort_order);
