import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

// npm provides its JS entry point on every platform, including Windows.
function npm(...args) {
  const result = spawnSync(
    process.execPath,
    [process.env.npm_execpath, ...args],
    {
      stdio: "inherit",
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync("node_modules/next/package.json")) npm("ci");
npm("run", "dev");
