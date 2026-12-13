// The only bridge between the page and the computer. The page reaches it as window.sketchBridge.
const { contextBridge, ipcRenderer } = require("electron");

const listeners = new Map(); // process id -> callback(type, payload)
ipcRenderer.on("proc", (_e, id, type, payload) => {
  const cb = listeners.get(id); if (!cb) return;
  if (type === "exit" || type === "error") listeners.delete(id);
  cb(type, payload);
});

contextBridge.exposeInMainWorld("sketchBridge", {
  platform: process.platform,
  invoke: (name, ...args) => ipcRenderer.invoke("api", name, ...args),
  spawn: (id, command, opts, cb) => { listeners.set(id, cb); ipcRenderer.send("spawn", id, command, opts); },
  stdin: (id, data, end) => ipcRenderer.send("stdin", id, data, end),
  kill: (id) => ipcRenderer.send("kill", id),
});
