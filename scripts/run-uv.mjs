// Usage: node scripts/run-uv.mjs <command...>   Runs a command in the project's Python environment.
import { requireUv, run, root } from "./lib.mjs";

requireUv();
process.exit(await run("uv", ["run", ...process.argv.slice(2)], { cwd: root }));
