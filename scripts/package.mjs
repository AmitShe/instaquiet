import { execFileSync } from 'node:child_process';
import { mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const temp = await mkdtemp(join(tmpdir(), 'instaquiet-package-'));

try {
  const iphoneTemp = join(temp, 'InstaQuiet-iPhone.zip');
  execFileSync('zip', ['-q', '-j', iphoneTemp,
    join(dist, 'instaquiet.user.js'),
    join(root, 'docs/START-HERE-iPhone.txt')]);
  await rename(iphoneTemp, join(dist, 'InstaQuiet-iPhone.zip'));

  const chromeTemp = join(temp, 'InstaQuiet-Chrome.zip');
  execFileSync('zip', ['-q', '-r', chromeTemp, 'manifest.json', 'content.js'], {
    cwd: join(dist, 'webextension'),
  });
  await rename(chromeTemp, join(dist, 'InstaQuiet-Chrome.zip'));
} finally {
  await rm(temp, { recursive: true, force: true });
}

console.log('Packaged dist/InstaQuiet-iPhone.zip and dist/InstaQuiet-Chrome.zip.');
