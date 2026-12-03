import { PGlite } from "@electric-sql/pglite";
import { mkdirSync } from "node:fs";
import { products, pages } from "../../packages/domain/seed";
export async function createDatabase(path?: string) {
  if (path) mkdirSync(path, { recursive: true });
  const db = new PGlite(path);
  await db.exec("CREATE TABLE IF NOT EXISTS customer_accounts (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,salt TEXT NOT NULL,password TEXT NOT NULL)");
  await db.exec("ALTER TABLE customer_accounts ADD COLUMN IF NOT EXISTS recovery TEXT");
  await db.exec(
    `CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT,version INTEGER NOT NULL DEFAULT 1,data JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(kind,id)); CREATE INDEX IF NOT EXISTS records_owner ON records(kind,owner); CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, owner TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'guest', expires TIMESTAMPTZ NOT NULL); CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY,data JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now()); CREATE TABLE IF NOT EXISTS idempotency (owner TEXT NOT NULL,key TEXT NOT NULL,response JSONB NOT NULL,PRIMARY KEY(owner,key)); CREATE TABLE IF NOT EXISTS migrations (version INTEGER PRIMARY KEY,applied_at TIMESTAMPTZ DEFAULT now()); INSERT INTO migrations(version) VALUES(1) ON CONFLICT DO NOTHING;`,
  );
  for (const p of products)
    await db.query(
      "INSERT INTO records(kind,id,data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      ["product", p.id, JSON.stringify(p)],
    );
  for (const [id, p] of Object.entries(pages))
    await db.query(
      "INSERT INTO records(kind,id,data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      ["page", id, JSON.stringify(p)],
    );
  return db;
}
export type Database = Awaited<ReturnType<typeof createDatabase>>;
