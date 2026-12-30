import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const migrationsDir = new URL("../migrations/", import.meta.url);

// Minimal versions of the Supabase features our migrations use
const supabaseSetup = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on functions to anon, authenticated, service_role;

  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    bucket_id text, name text, created_at timestamptz default now()
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[]
    language sql immutable as $$ select (string_to_array(name, '/'))[:1] $$;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;

  create schema cron;
  create function cron.schedule(name text, schedule text, command text)
    returns bigint language sql as $$ select 1::bigint $$;
`;

export async function createTestDb() {
  const db = new PGlite();
  await db.exec(supabaseSetup);

  for (const file of readdirSync(migrationsDir).sort()) {
    const sql = readFileSync(new URL(file, migrationsDir), "utf8");
    await db.exec(sql.replace(/^create extension .*$/gm, ""));
  }

  return db;
}

// Runs a query the way Supabase would for a signed-in user, a visitor or the
// service role. The savepoint lets a test carry on after an expected error.
export async function queryAs(
  db: PGlite,
  role: "anon" | "authenticated" | "service_role",
  userId: string,
  sql: string,
  params: unknown[] = [],
) {
  await db.exec("savepoint before_query");
  try {
    await db.query("select set_config('test.user_id', $1, true)", [userId]);
    await db.exec(`set local role ${role}`);
    const { rows } = await db.query<Record<string, unknown>>(sql, params);
    await db.exec("reset role");
    return rows;
  } catch (error) {
    await db.exec("rollback to savepoint before_query");
    throw error;
  }
}
