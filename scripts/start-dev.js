/**
 * Startup terpadu TemuIn:
 * Menjalankan backend lokal (`mock-server.js`) dan Expo CLI secara bersamaan
 * dengan satu perintah (`npm start`, `npm run start:dev`, `npm run android`, `npm run web`).
 *
 * Fitur:
 * - Mendeteksi apakah backend sudah aktif di port 3001 agar tidak menjalankan instance ganda.
 * - Menunggu endpoint `/api/health` benar-benar merespons 200 OK sebelum membuka Expo.
 * - Mendeteksi IP LAN komputer secara otomatis dan meneruskan `EXPO_PUBLIC_API_URL`
 *   agar HP fisik pada jaringan Wi-Fi yang sama dapat menjangkau server lokal.
 * - Mengaktifkan `adb reverse tcp:3001 tcp:3001` secara opsional bila HP Android terhubung via USB.
 * - Menghentikan proses backend anak secara bersih saat proses utama ditutup.
 */

const { execFile, spawn } = require('child_process');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_SCRIPT = path.join(ROOT_DIR, 'mock-server.js');
const EXPO_CLI_PATH = require.resolve('expo/bin/cli');
const PORT = Number(process.env.PORT) || 3001;

const VIRTUAL_IFACE_REGEX =
  /(vethernet|virtualbox|vmware|hyper-v|wsl|loopback|tailscale|zerotier|hamachi|docker|vbox)/i;

function detectLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      const isPrivate =
        addr.address.startsWith('192.168.') ||
        addr.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(addr.address);
      if (!isPrivate) continue;

      const isVirtual = VIRTUAL_IFACE_REGEX.test(name);
      const isWifiOrEth = /(wi-?fi|wlan|ethernet|en0|eth0)/i.test(name);
      candidates.push({
        address: addr.address,
        score: (isWifiOrEth ? 2 : 0) + (isVirtual ? -5 : 1),
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || null;
}

function checkTemuinHealth() {
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path: '/api/health',
        timeout: 1000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const json = JSON.parse(body);
            resolve(res.statusCode === 200 && json?.status === 'ok');
          } catch {
            resolve(false);
          }
        });
      }
    );

    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function isPortOccupied() {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', (err) => {
        resolve(err.code === 'EADDRINUSE');
      })
      .once('listening', () => {
        tester.close(() => resolve(false));
      })
      .listen(PORT, '0.0.0.0');
  });
}

async function waitForHealthReady(maxWaitMs = 4500) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < maxWaitMs) {
    if (await checkTemuinHealth()) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

function tryAdbReverse() {
  return new Promise((resolve) => {
    execFile('adb', ['reverse', `tcp:${PORT}`, `tcp:${PORT}`], { timeout: 1500 }, (err) => {
      if (!err) {
        console.log(`[Backend] ADB reverse aktif (HP via USB dapat mengakses localhost:${PORT}).`);
      }
      resolve();
    });
  });
}

async function startBackendIfNeeded() {
  const alreadyHealthy = await checkTemuinHealth();
  if (alreadyHealthy) {
    console.log(
      `[Backend] Server lokal TemuIn sudah berjalan di port ${PORT}; memakai instance aktif tanpa duplikasi.`
    );
    return { proc: null, ready: true };
  }

  const occupied = await isPortOccupied();
  if (occupied) {
    console.error(
      `[Backend ERROR] Port ${PORT} sedang dipakai aplikasi lain dan tidak merespons /api/health TemuIn.`
    );
    console.error(
      `[Backend ERROR] Tutup proses pada port ${PORT} atau jalankan dengan PORT berbeda agar backend lokal dapat aktif.`
    );
    return { proc: null, ready: false };
  }

  const backendProc = spawn(process.execPath, [BACKEND_SCRIPT], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let spawnError = null;
  let exitedEarly = false;

  backendProc.stdout.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) {
      for (const line of text.split(/\r?\n/)) {
        console.log(`[Backend] ${line}`);
      }
    }
  });

  backendProc.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) {
      for (const line of text.split(/\r?\n/)) {
        console.error(`[Backend ERROR] ${line}`);
      }
    }
  });

  backendProc.on('error', (err) => {
    spawnError = err;
    console.error(`[Backend ERROR] Gagal menjalankan mock-server.js: ${err.message}`);
  });

  backendProc.on('exit', (code) => {
    exitedEarly = true;
    if (code && code !== 0) {
      console.error(`[Backend ERROR] Server lokal berhenti dengan kode keluar ${code}.`);
    }
  });

  const ready = await waitForHealthReady(4500);
  if (!ready || spawnError || exitedEarly) {
    console.error(
      `[Backend ERROR] Server lokal di port ${PORT} belum siap merespons /api/health. Aplikasi tetap dijalankan dengan fallback Supabase/offline cache.`
    );
    return { proc: exitedEarly ? null : backendProc, ready: false };
  }

  return { proc: backendProc, ready: true };
}

function stopChildProcess(proc) {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && proc.pid) {
      execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], () => {});
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    // Abaikan jika proses sudah berhenti
  }
}

async function main() {
  const extraArgs = process.argv.slice(2);
  const expoArgs = [EXPO_CLI_PATH, 'start', ...extraArgs];

  const { proc: backendProc, ready } = await startBackendIfNeeded();
  const lanIp = detectLanIp();

  if (ready) {
    console.log(`[Backend] Status: AKTIF (http://localhost:${PORT}/api/health)`);
    if (lanIp) {
      console.log(`[Backend] Alamat Jaringan Lokal (HP Fisik Wi-Fi sama): http://${lanIp}:${PORT}`);
    } else {
      console.log(
        '[Backend] Peringatan: IP LAN Wi-Fi tidak terdeteksi; emulator memakai 10.0.2.2, HP USB membutuhkan adb reverse.'
      );
    }
    await tryAdbReverse();
  }

  const expoEnv = { ...process.env };
  if (!expoEnv.EXPO_PUBLIC_API_URL && lanIp) {
    expoEnv.EXPO_PUBLIC_API_URL = `http://${lanIp}:${PORT}`;
    console.log(`[Expo] Menggunakan EXPO_PUBLIC_API_URL=${expoEnv.EXPO_PUBLIC_API_URL}`);
  }

  let expoProc = null;
  let cleaningUp = false;

  const cleanup = () => {
    if (cleaningUp) return;
    cleaningUp = true;
    stopChildProcess(backendProc);
  };

  process.on('SIGINT', () => {
    if (expoProc && !expoProc.killed) {
      try {
        expoProc.kill('SIGINT');
      } catch {
        // ignore
      }
    }
    cleanup();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    if (expoProc && !expoProc.killed) {
      try {
        expoProc.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
    cleanup();
    process.exit(0);
  });

  expoProc = spawn(process.execPath, expoArgs, {
    cwd: ROOT_DIR,
    env: expoEnv,
    stdio: 'inherit',
  });

  expoProc.on('error', (err) => {
    console.error(`[Expo ERROR] Gagal menjalankan Expo CLI: ${err.message}`);
    cleanup();
    process.exit(1);
  });

  expoProc.on('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

main();
