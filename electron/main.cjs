const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = !app.isPackaged && process.env.ELECTRON_DEV === 'true';

function resolveWindowIcon() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(__dirname, '../electron-assets/icon.ico'),
          path.join(__dirname, '../electron-assets/icon.png'),
          path.join(__dirname, '../dist/favicon.ico'),
        ]
      : [
          path.join(__dirname, '../electron-assets/icon.png'),
          path.join(__dirname, '../dist/assets/brand/icon-192.png'),
        ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function isBlockedProductionShortcut(input) {
  if (input.type !== 'keyDown') return false;
  const key = String(input.key || '').toLowerCase();
  const ctrlOrCmd = Boolean(input.control || input.meta);

  // Function keys: DevTools (F12) and Refresh (F5)
  if (key === 'f12' || key === 'f5') return true;

  // DevTools / Inspect / Console / Hard reload shortcuts
  if (ctrlOrCmd && input.shift && ['i', 'j', 'c', 'k', 'r'].includes(key)) {
    return true;
  }

  // Reload / View Source / Save Page / Print
  if (ctrlOrCmd && ['r', 'u', 'p', 's'].includes(key)) {
    return true;
  }

  // macOS DevTools (Cmd+Option+I/J/C/U)
  if (input.meta && input.alt && ['i', 'j', 'c', 'u'].includes(key)) {
    return true;
  }

  return false;
}

function createMainWindow() {
  const iconPath = resolveWindowIcon();

  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: 'عقاري عندك — 3aqar.app',
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev,
      spellcheck: true,
    },
  });

  // Completely strip the top application menu bar while keeping standard Windows title buttons
  win.removeMenu();
  win.setMenuBarVisibility(false);

  if (!isDev) {
    win.webContents.on('before-input-event', (event, input) => {
      if (isBlockedProductionShortcut(input)) {
        event.preventDefault();
      }
    });

    win.webContents.on('devtools-opened', () => {
      win.webContents.closeDevTools();
    });

    // Suppress default Chromium context menu (removes "Inspect Element" and reload options)
    win.webContents.on('context-menu', (event) => {
      event.preventDefault();
    });
  }

  // Open WhatsApp (wa.me) and external links safely in the OS default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' };
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.handle('app:getVersion', () => app.getVersion());

ipcMain.handle('app:openExternal', async (_event, targetUrl) => {
  try {
    const parsed = new URL(String(targetUrl));
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      await shell.openExternal(parsed.toString());
      return true;
    }
  } catch {
    return false;
  }
  return false;
});

app.whenReady().then(() => {
  // Proper Windows taskbar grouping & custom icon association
  if (process.platform === 'win32') {
    app.setAppUserModelId('app.aqar.desktop');
  }

  // Globally remove default Electron File/Edit/View/Window/Help menu bar
  Menu.setApplicationMenu(null);

  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
