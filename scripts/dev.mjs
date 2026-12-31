import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { requireUv, root } from "./lib.mjs";

requireUv();
const win = process.platform === "win32";
const children = [
  spawn("uv", ["run", "uvicorn", "app.asgi:app", "--port", "8000", "--reload"], {
    cwd: resolve(root, "backend"),
    stdio: "inherit",
    shell: win,
  }),
  spawn("npm", ["run", "dev", "--workspace", "frontend"], { cwd: root, stdio: "inherit", shell: win }),
];

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill();
  process.exit(code);
}
for (const c of children) c.on("exit", (code) => stop(code ?? 0));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
