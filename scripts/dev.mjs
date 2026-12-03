import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createConnection } from "node:net";
if (existsSync(".env")) process.loadEnvFile(".env");
// Never open the PGlite directory from a second API process.
for (const port of [3000, Number(process.env.PORT || 4000)]) {
  const occupied = await new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.setTimeout(1000, () => {
      socket.destroy();
      resolve(false);
    });
  });
  if (occupied) {
    console.error(
      `Port ${port} sudah digunakan. Gunakan server yang aktif; jangan membuka database dari proses kedua.`,
    );
    process.exit(1);
  }
}
const production = process.argv.includes("--production");
const children = [
  spawn(process.execPath, ["--import", "tsx", "apps/api/main.ts"], {
    stdio: "inherit",
    env: process.env,
  }),
  spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      production ? "start" : "dev",
      "apps/web",
      "-p",
      "3000",
      ...(production ? [] : ["--webpack"]),
      "-H",
      "127.0.0.1",
    ],
    { stdio: "inherit", env: process.env },
  ),
];
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    for (const child of children) child.kill();
    process.exit(0);
  });
for (const child of children)
  child.on("exit", (code) => {
    if (code) {
      for (const other of children) other.kill();
      process.exit(code);
    }
  });
