import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ANDROID_APP_DIR = path.dirname(__filename);
const REPO_ROOT = path.resolve(ANDROID_APP_DIR, '..');
const CLIENT_DIST = path.join(REPO_ROOT, 'app', 'client', 'dist');
const WWW_DIR = path.join(ANDROID_APP_DIR, 'www');
const ANDROID_DIR = path.join(ANDROID_APP_DIR, 'android');

if (!fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
  throw new Error(`Missing built dist at ${CLIENT_DIST}. Run "npm run build" in app/client first.`);
}

// Copy latest web production build into android-app/www
fs.rmSync(WWW_DIR, { recursive: true, force: true });
fs.cpSync(CLIENT_DIST, WWW_DIR, { recursive: true });

// Ensure Capacitor Android project exists
if (!fs.existsSync(ANDROID_DIR)) {
  console.log('[android-app] Adding Capacitor Android platform...');
  execSync('npx.cmd cap add android', { cwd: ANDROID_APP_DIR, stdio: 'inherit' });
}

// Sync web assets into android/app/src/main/assets/public
console.log('[android-app] Syncing web assets to Android project...');
execSync('npx.cmd cap sync android', { cwd: ANDROID_APP_DIR, stdio: 'inherit' });

console.log(
  JSON.stringify(
    {
      ok: true,
      wwwDir: WWW_DIR,
      androidDir: ANDROID_DIR,
      syncedAssets: fs.readdirSync(path.join(WWW_DIR, 'assets')).length,
    },
    null,
    2
  )
);
