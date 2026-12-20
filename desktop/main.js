// SOCready desktop (Linux) — wraps the same web app the Android APK uses.
// Text-to-speech: speech-dispatcher (spd-say) or espeak-ng, installed with the .deb.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Lets Chromium's built-in speechSynthesis use speech-dispatcher as a fallback.
app.commandLine.appendSwitch('enable-speech-dispatcher');

function which(cmd) {
  const dirs = (process.env.PATH || '/usr/bin:/bin').split(':').concat(['/usr/bin', '/usr/local/bin']);
  for (const d of dirs) { const f = path.join(d, cmd); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch (e) { } }
  return null;
}
const ENGINE = which('spd-say') ? 'spd-say' : which('espeak-ng') ? 'espeak-ng' : which('espeak') ? 'espeak' : null;

let win = null;
let child = null;
let token = 0;

function stopSpeech() {
  token++;
  if (child) { try { child.kill('SIGTERM'); } catch (e) { } child = null; }
  if (ENGINE === 'spd-say') { try { spawnSync('spd-say', ['-C'], { timeout: 1500 }); } catch (e) { } }
}

function speak(text, rate) {
  stopSpeech();
  if (!ENGINE || !text) return;
  const my = ++token;
  rate = Math.max(0.5, Math.min(2, Number(rate) || 1));
  let args;
  if (ENGINE === 'spd-say') {
    args = ['-w', '-l', 'en', '-r', String(Math.round(Math.max(-100, Math.min(100, (rate - 1) * 100)))), '--', text];
  } else {
    args = ['-v', 'en-us', '-s', String(Math.round(170 * rate)), '--', text];
  }
  child = spawn(ENGINE, args, { stdio: 'ignore' });
  const done = () => { if (my === token && win && !win.isDestroyed()) win.webContents.send('tts-done'); };
  child.on('exit', done);
  child.on('error', done);
}

ipcMain.on('tts-available', (e) => { e.returnValue = !!ENGINE; });
ipcMain.on('tts-speak', (e, text, rate) => speak(String(text || ''), rate));
ipcMain.on('tts-stop', () => stopSpeech());

function createWindow() {
  win = new BrowserWindow({
    width: 480, height: 920, minWidth: 360, minHeight: 600,
    title: 'SOCready', backgroundColor: '#0D1017', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
  // Links (e.g. study resources) open in the normal browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); } });
  // Esc works like the phone's back button.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape') { e.preventDefault(); win.webContents.executeJavaScript('window.handleBack && window.handleBack()'); }
  });
  win.on('closed', () => { stopSpeech(); win = null; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { stopSpeech(); app.quit(); });
