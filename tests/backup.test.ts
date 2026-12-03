import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { createDatabase } from "../apps/api/db";
test("database snapshot restores schema and records", async () => {
  const db = await createDatabase();
  const before = await db.query("SELECT id FROM records ORDER BY id");
  const snapshot = await db.dumpDataDir("gzip");
  const restored = new PGlite({ loadDataDir: snapshot });
  try {
    assert.deepEqual(
      (await restored.query("SELECT id FROM records ORDER BY id")).rows,
      before.rows,
    );
    assert.equal(
      (await restored.query("SELECT version FROM migrations")).rows.length,
      1,
    );
  } finally {
    await restored.close();
    await db.close();
  }
});
