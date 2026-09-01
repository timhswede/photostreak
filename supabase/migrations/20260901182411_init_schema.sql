create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  created_at timestamptz not null default now()
);

create table prompts (
  id uuid primary key default gen_random_uuid(),
  prompt_date date unique not null,
  prompt_text text not null
);

create table streak_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  entry_date date not null,
  photo_url text not null,
  prompt_id uuid references prompts(id),
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

alter table profiles enable row level security;
alter table streak_entries enable row level security;
alter table prompts enable row level security;

-- profiles: anyone can read (needed for public profile pages), only the owner can write
create policy "profiles are publicly readable"
  on profiles for select using (true);

create policy "users can update their own profile"
  on profiles for update using (auth.uid() = id);

-- streak_entries: publicly readable (for public profile pages), only owner can write
create policy "streak entries are publicly readable"
  on streak_entries for select using (true);

create policy "users can insert their own streak entries"
  on streak_entries for insert with check (auth.uid() = user_id);

create policy "users can update their own streak entries"
  on streak_entries for update using (auth.uid() = user_id);

-- prompts: readable by everyone, writable by no one via the client
create policy "prompts are publicly readable"
  on prompts for select using (true);