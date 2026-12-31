import { spawn, spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function hasUv() {
  const r = spawnSync("uv", ["--version"], { stdio: "ignore" });
  return r.status === 0;
}

export function requireUv() {
  if (!hasUv()) {
    console.error(
      "\nAccountable needs uv to run its backend, and it was not found.\n" +
        "Install it from https://docs.astral.sh/uv/ and run this command again.\n",
    );
    process.exit(1);
  }
}

/** Run a command to completion; resolves with its exit code. */
export function run(cmd, args, opts = {}) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { stdio: "inherit", cwd: root, shell: process.platform === "win32", ...opts });
    child.on("exit", (code) => done(code ?? 1));
    child.on("error", () => done(1));
  });
}
