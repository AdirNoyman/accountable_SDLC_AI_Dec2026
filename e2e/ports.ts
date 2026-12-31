import { tmpdir } from "node:os";
import { join } from "node:path";

export const API_PORT = 8100;
export const WEB_PORT = 5183;
export const BASE = `http://127.0.0.1:${WEB_PORT}`;
export const API = `http://127.0.0.1:${API_PORT}/api`;
// One fixed file outside the project, so a run never touches data/accountable.db (R-37).
export const DB_FILE = join(tmpdir(), "accountable-e2e", "e2e.db");
