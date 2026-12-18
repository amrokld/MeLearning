import { spawnSync } from "node:child_process";
const env = {
  ...process.env,
  VITE_SUPABASE_URL: "http://localhost:4173/api/test",
  VITE_SUPABASE_PUBLISHABLE_KEY: "test-only",
  MOCK_AUTH: "1",
};
function run(args, environment) {
  const r = spawnSync(
    process.execPath,
    [process.env.npm_execpath, "run", ...args],
    { env: environment, stdio: "inherit" },
  );
  if (r.status !== 0) throw Error(args.join(" "));
}
try {
  run(["build"], env);
  run(["e2e", "--", "account.spec.ts"], env);
} finally {
  run(["build"], process.env);
}
