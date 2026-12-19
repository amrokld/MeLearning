import { execFile } from "node:child_process";
import { promisify } from "node:util";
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
  const args = [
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
    "-Atq",
    "-c",
  ];
  const attempts = await Promise.all(
    Array.from({ length: 14 }, () =>
      promisify(execFile)(
        "psql",
        [
          ...args,
          "set role service_role; select claim_turn('00000000-0000-0000-0000-000000000002');",
        ],
        { windowsHide: true, env: { ...process.env, PGPASSWORD: key } },
      ),
    ),
  );
  if (attempts.filter((a) => a.stdout.trim() === "t").length !== 10)
    throw Error("Concurrent quota failed");
  console.log("Ten of fourteen concurrent requests granted");
  run(
    "psql",
    ...args,
    "delete from auth.users; do $check$ begin if exists(select from study_events) or exists(select from study_devices) or exists(select from tutor_usage) then raise exception 'owner records remain';end if;end $check$;",
  );
} finally {
  run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop");
}
