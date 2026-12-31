import { requireUv, run, root } from "./lib.mjs";

requireUv();
process.exit(await run("uv", ["sync"], { cwd: root }));
