const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let mainWindow = null;

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

function sendToWindow(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)',
    backgroundColor: '#070C1E',
    icon: path.join(__dirname, '../build/icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open external HTTP/HTTPS links in the user's default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://localhost') || url.startsWith('file://') || url.startsWith('blob:') || url.startsWith('about:')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendToWindow('updater:checking');
  });

  autoUpdater.on('update-available', (info) => {
    sendToWindow('updater:available', {
      version: info?.version,
      releaseNotes: typeof info?.releaseNotes === 'string' ? info.releaseNotes : '',
      releaseDate: info?.releaseDate,
    });
  });

  autoUpdater.on('update-not-available', () => {
    sendToWindow('updater:not-available');
  });

  autoUpdater.on('download-progress', (progress) => {
    sendToWindow('updater:progress', {
      percent: Math.round(progress?.percent || 0),
      transferred: progress?.transferred || 0,
      total: progress?.total || 0,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendToWindow('updater:downloaded', {
      version: info?.version,
    });
  });

  autoUpdater.on('error', (err) => {
    // Emit cleanly without crashing; renderer will still use Supabase/remote version check
    sendToWindow('updater:error', {
      message: err?.message || 'Update check error',
    });
  });
}

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();

  // Delay native updater check slightly after window ready (only when packaged)
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 3500);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle('app:get-version', () => app.getVersion());

ipcMain.handle('app:open-external', async (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

ipcMain.handle('updater:check', async () => {
  if (!app.isPackaged) {
    return { status: 'dev-mode' };
  }
  try {
    const res = await autoUpdater.checkForUpdates();
    return { status: 'checked', version: res?.updateInfo?.version };
  } catch (err) {
    return { status: 'error', message: err?.message };
  }
});

ipcMain.handle('updater:download', async () => {
  if (!app.isPackaged) return false;
  await autoUpdater.downloadUpdate();
  return true;
});

ipcMain.handle('updater:install', () => {
  if (!app.isPackaged) return false;
  autoUpdater.quitAndInstall(false, true);
  return true;
});

