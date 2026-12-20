const { contextBridge, ipcRenderer } = require('electron');

let available = false;
try { available = ipcRenderer.sendSync('tts-available'); } catch (e) { }

contextBridge.exposeInMainWorld('DesktopTTS', {
  isReady: () => available,
  speak: (text, rate) => ipcRenderer.send('tts-speak', text, rate),
  stop: () => ipcRenderer.send('tts-stop')
});

ipcRenderer.on('tts-done', () => window.dispatchEvent(new Event('desktoptts-done')));
