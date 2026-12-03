import { PGlite } from "@electric-sql/pglite";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
// Offline utility: stop the API before opening its PGlite directory.
async function main() {
  const restore = process.argv[2] === "restore";
  const source = process.env.DATABASE_PATH || ".data/lancar-jaya-thesis";
  if (restore) {
    const file = process.argv[3],
      destination = process.argv[4];
    if (!file || !destination)
      throw new Error(
        "Usage: backup.ts restore backup.tar.gz NEW_DATABASE_DIRECTORY",
      );
    const target = resolve(destination);
    if (existsSync(target))
      throw new Error(
        "Restore only accepts a NEW directory to avoid overwriting data.",
      );
    const data = await readFile(file);
    const db = new PGlite(target, { loadDataDir: new Blob([data]) });
    await db.waitReady;
    console.log("Restored:", target);
    await db.close();
    return;
  }
  if (!existsSync(source))
    throw new Error("Database not found. Run the app once before backup.");
  const db = new PGlite(source);
  await db.waitReady;
  const snapshot = await db.dumpDataDir("gzip");
  await mkdir("backups", { recursive: true });
  const file =
    "backups/lancar-jaya-" +
    new Date().toISOString().replaceAll(":", "-") +
    ".tar.gz";
  await writeFile(file, Buffer.from(await snapshot.arrayBuffer()));
  console.log(file);
  await db.close();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
