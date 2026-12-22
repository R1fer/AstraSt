import { spawn, spawnSync } from 'node:child_process';
import { existsSync, unlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT, 'frontend');

function readArg(names) {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    for (const name of names) {
      if (argv[i] === name && argv[i + 1]) return argv[i + 1];
      if (argv[i].startsWith(`${name}=`)) return argv[i].slice(name.length + 1);
    }
  }
  return undefined;
}

function findFreePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, host, () => {
      const address = srv.address();
      const freePort = typeof address === 'object' && address ? address.port : 0;
      srv.close(() => resolve(freePort));
    });
  });
}

const host = readArg(['--host', '-H']) || '0.0.0.0';
const port = String(readArg(['--port', '-p']) || process.env.PORT || 4200);

const pythonBin =
  process.platform === 'win32'
    ? path.join(ROOT, '.venv', 'Scripts', 'python.exe')
    : path.join(ROOT, '.venv', 'bin', 'python');

if (!existsSync(pythonBin)) {
  console.error(
    '[astra] Python virtualenv not found. Run:\n  uv venv .venv --python 3.12\n  uv pip install --python .venv/Scripts/python.exe -r requirements.txt',
  );
  process.exit(1);
}

const apiPort = process.env.ASTRA_API_PORT || String(await findFreePort());
const proxyPath = path.join(os.tmpdir(), `astra-proxy-${process.pid}.json`);
writeFileSync(
  proxyPath,
  JSON.stringify(
    {
      '/api': {
        target: `http://127.0.0.1:${apiPort}`,
        secure: false,
        changeOrigin: true,
      },
    },
    null,
    2,
  ),
);

const children = [];
let shuttingDown = false;

function prefixOutput(child, label) {
  for (const stream of [child.stdout, child.stderr]) {
    if (!stream) continue;
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.trim()) console.log(`[${label}] ${line}`);
      }
    });
  }
}

function killChild(child) {
  if (!child || child.exitCode !== null || child.signalCode) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore already-exited processes
  }
}

function cleanupProxyFile() {
  try {
    if (existsSync(proxyPath)) unlinkSync(proxyPath);
  } catch {
    // ignore temp cleanup failures
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) killChild(child);
  cleanupProxyFile();
  setTimeout(() => process.exit(code), 300).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// 1. FastAPI backend (dynamically allocated local port avoids collisions)
const api = spawn(
  pythonBin,
  ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', apiPort],
  { cwd: ROOT, env: { ...process.env, PYTHONUNBUFFERED: '1' } },
);
children.push(api);
prefixOutput(api, 'api');
api.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[api] FastAPI exited with code ${code}`);
    shutdown(code ?? 1);
  }
});

// 2. Angular dev server (spawned directly via node to avoid shell wrappers)
const ngEntry = path.join(FRONTEND_DIR, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
if (!existsSync(ngEntry)) {
  console.error('[web] Angular dependencies not found. Run: npm --prefix frontend install');
  killChild(api);
  cleanupProxyFile();
  process.exit(1);
}

const web = spawn(
  process.execPath,
  [
    ngEntry,
    'serve',
    '--proxy-config',
    proxyPath,
    '--host',
    host,
    '--port',
    port,
  ],
  { cwd: FRONTEND_DIR, env: process.env },
);
children.push(web);
prefixOutput(web, 'web');
web.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[web] Angular dev server exited with code ${code}`);
    if (code !== 0) {
      console.error(`[web] Hint: if port ${port} is busy, run with another port: npm run dev -- --port 4201`);
    }
    shutdown(code ?? 1);
  }
});

console.log(`\n  Astra dev environment starting:`);
console.log(`  ➜ Web (Angular):  http://localhost:${port}/`);
console.log(`  ➜ API (FastAPI):  http://127.0.0.1:${apiPort}/docs (proxied via /api)\n`);
