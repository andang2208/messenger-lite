import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { applyPakeLowMemPatch } from './apply-pake-lowmem.mjs';

applyPakeLowMemPatch();

const extraArgs = process.argv.slice(2);
const env = { ...process.env };

// MinGW windres fails when the Cargo target directory path contains spaces
// (e.g. "Messenger Lite"). Use a space-free target directory on Windows.
if (process.platform === 'win32' && !env.CARGO_TARGET_DIR) {
  const baseDir = env.LOCALAPPDATA || os.tmpdir();
  const targetDir = path.join(baseDir, 'pake-messenger-lite-target');
  if (!/\s/.test(targetDir)) {
    env.CARGO_TARGET_DIR = targetDir;
  }
}

const pakeBin = path.resolve('node_modules', 'pake-cli', 'dist', 'cli.js');
const result = spawnSync(
  process.execPath,
  [pakeBin, '--config', 'pake.config.json', ...extraArgs],
  {
    stdio: 'inherit',
    env,
  }
);

process.exit(result.status ?? 1);
