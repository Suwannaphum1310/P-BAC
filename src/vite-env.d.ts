/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string;

interface ElectronBridgeAPI {
  isElectron: boolean;
  platform: string;
  getVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<boolean>;
  checkForUpdates: () => Promise<{ status: string; version?: string; message?: string }>;
  downloadUpdate: () => Promise<boolean>;
  installUpdate: () => Promise<boolean>;
  onUpdateAvailable: (cb: (info: { version?: string; releaseNotes?: string; releaseDate?: string }) => void) => () => void;
  onUpdateNotAvailable: (cb: () => void) => () => void;
  onDownloadProgress: (cb: (progress: { percent: number; transferred: number; total: number }) => void) => () => void;
  onUpdateDownloaded: (cb: (info: { version?: string }) => void) => () => void;
  onUpdateError: (cb: (err: { message?: string }) => void) => () => void;
}

interface Window {
  electronAPI?: ElectronBridgeAPI;
}
