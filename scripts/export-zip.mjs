import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const distDir = join(root, 'dist');
const outDir = join(root, 'exports');

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
const customName = process.argv[2]?.replace(/\.zip$/i, '').replace(/[^a-zA-Z0-9._-]/g, '-');
const zipName = `${customName || `nora-export-${stamp}`}.zip`;
const zipPath = join(outDir, zipName);

console.log('1/2 Building production bundle...');
execSync('npm run build', { cwd: root, stdio: 'inherit' });

if (!existsSync(distDir)) {
  throw new Error(`Build output not found at ${distDir}`);
}

mkdirSync(outDir, { recursive: true });
if (existsSync(zipPath)) rmSync(zipPath);

console.log(`2/2 Creating ${zipName}...`);
if (process.platform === 'win32') {
  const esc = (p) => p.replace(/'/g, "''");
  const ps = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${esc(distDir)}', '${esc(zipPath)}')`;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });
}

const sizeMb = (statSync(zipPath).size / (1024 * 1024)).toFixed(2);
console.log(`\nReady to share: ${zipPath} (${sizeMb} MB)`);
console.log('Recipients can unzip and open index.html directly in any browser.');
