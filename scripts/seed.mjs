import { resolve } from "node:path";
import { requireUv, run, root } from "./lib.mjs";

requireUv();
process.exit(await run("uv", ["run", "python", "-m", "app.seed"], { cwd: resolve(root, "backend") }));
