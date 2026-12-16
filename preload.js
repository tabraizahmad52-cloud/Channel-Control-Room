const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ccr', {
  getState: () => ipcRenderer.invoke('get-state'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  setKey: (providerId, key, model, accountId) => ipcRenderer.invoke('set-key', providerId, key, model, accountId),
  removeKey: (providerId, accountId) => ipcRenderer.invoke('remove-key', providerId, accountId),
  testKey: (providerId, accountId) => ipcRenderer.invoke('test-key', providerId, accountId),
  chooseFolder: () => ipcRenderer.invoke('choose-folder'),
  openFolder: () => ipcRenderer.invoke('open-folder'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  exportBackup: () => ipcRenderer.invoke('export-backup'),
  exportAccountBackup: (accountId) => ipcRenderer.invoke('export-account-backup', accountId),
  importBackup: () => ipcRenderer.invoke('import-backup'),
  runAutomation: (args) => ipcRenderer.invoke('run-automation', args),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  setUpdateFeed: (url) => ipcRenderer.invoke('set-update-feed', url),
  onUpdateStatus: (cb) => ipcRenderer.on('update-status', (_e, st) => cb(st)),
  onLog: (cb) => ipcRenderer.on('process-log', (_e, entry) => cb(entry))
});
