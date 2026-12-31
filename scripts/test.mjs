import { requireUv, run } from "./lib.mjs";

requireUv();
const steps = [
  ["Backend (pytest)", "npm", ["run", "test:backend"]],
  ["Frontend (Vitest)", "npm", ["run", "test:frontend"]],
  ["End to end (Playwright)", "npm", ["run", "test:e2e"]],
];
let failed = false;
for (const [label, cmd, args] of steps) {
  console.log(`\n=== ${label} ===`);
  if ((await run(cmd, args)) !== 0) {
    failed = true;
    console.error(`\n${label} failed.`);
    break;
  }
}
process.exit(failed ? 1 : 0);
