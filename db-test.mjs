import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "melearning-")),
  data = join(dir, "db"),
  file = join(dir, "pw");
const key = randomUUID();
const run = (cmd, ...args) =>
  execFileSync(cmd, args, {
    stdio: "inherit",
    windowsHide: true,
    env: { ...process.env, PGPASSWORD: key },
  });
writeFileSync(file, key, { mode: 0o600 });
try {
  run(
    "initdb",
    "-D",
    data,
    "-U",
    "tester",
    "-A",
    "scram-sha-256",
    "--pwfile=" + file,
    "-E",
    "UTF8",
    "--locale=C",
  );
} finally {
  unlinkSync(file);
}
try {
  run(
    "pg_ctl",
    "-D",
    data,
    "-l",
    join(dir, "db.log"),
    "-o",
    "-p 56473 -h 127.0.0.1" + (process.platform === "win32" ? "" : " -k ."),
    "-w",
    "start",
  );
} catch (error) {
  console.error(readFileSync(join(dir, "db.log"), "utf8"));
  throw error;
}
try {
  run(
    "psql",
    "-X",
    "-v",
    "ON_ERROR_STOP=1",
    "-h",
    "127.0.0.1",
    "-p",
    "56473",
    "-U",
    "tester",
    "-d",
    "postgres",
    "-f",
    "db.spec.sql",
  );
} finally {
  run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop");
}
