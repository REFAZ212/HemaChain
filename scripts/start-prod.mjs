import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import process from 'node:process';

const envFile = '.env';
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(args) {
  const result = spawnSync(npmCommand, args, { stdio: 'inherit', env: process.env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(['run', 'db:migrate']);

if (process.env.SEED_DEMO_DATA === 'true') {
  run(['run', 'db:seed']);
}

run(['run', 'start']);
