// Image-Gen Sketch Workflow: the desktop shell. It opens the page in app/ and gives it files, commands and the clipboard.
const { app, BrowserWindow, ipcMain, shell, clipboard, nativeImage } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");

const isWin = process.platform === "win32";
const full = (p) => (p.startsWith("~/") || p === "~" ? path.join(os.homedir(), p.slice(1)) : p);
const children = new Map(); // id -> child process

const api = {
  readFile: async (p, enc) => (await fs.readFile(full(p))).toString(enc === "base64" ? "base64" : "utf8"),
  writeFile: (p, data, enc) => fs.writeFile(full(p), Buffer.from(data, enc === "base64" ? "base64" : "utf8")),
  mkdir: (p) => fs.mkdir(full(p), { recursive: true }),
  readdir: async (p) => (await fs.readdir(full(p), { withFileTypes: true })).map((d) => ({ name: d.name, isFile: d.isFile(), isDirectory: d.isDirectory() })),
  exists: (p) => fs.access(full(p)).then(() => true, () => false),
  rename: (a, b) => fs.rename(full(a), full(b)),
  rm: (p) => fs.rm(full(p), { force: true }),
  homedir: async () => os.homedir(),
  trashItem: (p) => shell.trashItem(full(p)),
  openPath: async (p) => { const err = await shell.openPath(full(p)); if (err) throw new Error(err); },
  showItemInFolder: async (p) => shell.showItemInFolder(full(p)),
  clipboardImage: async (dataUrl) => clipboard.writeImage(nativeImage.createFromDataURL(dataUrl)),
};

ipcMain.handle("api", (_e, name, ...args) => {
  if (!Object.hasOwn(api, name)) throw new Error("Unknown call: " + name);
  return api[name](...args);
});

// Commands run through the user's shell, so tools on their PATH (codex, agy) are found.
// On macOS and Linux a login shell is used, because apps opened from the Finder get a short PATH.
ipcMain.on("spawn", (e, id, command, opts = {}) => {
  let child;
  try {
    child = isWin
      ? spawn(command, { shell: true, cwd: opts.cwd, windowsHide: true })
      : spawn(process.env.SHELL || "/bin/zsh", ["-lc", command], { cwd: opts.cwd, detached: true });
  } catch (err) { e.sender.send("proc", id, "error", String(err.message || err)); return; }
  children.set(id, child);
  const send = (type, payload) => { if (!e.sender.isDestroyed()) e.sender.send("proc", id, type, payload); };
  child.stdout.on("data", (c) => send("data", c.toString()));
  child.stderr.on("data", (c) => send("err", c.toString()));
  child.on("error", (err) => { children.delete(id); send("error", String(err.message || err)); });
  child.on("exit", (code) => { children.delete(id); send("exit", code); });
});
ipcMain.on("stdin", (_e, id, data, end) => {
  const child = children.get(id); if (!child) return;
  if (data) child.stdin.write(data);
  if (end) child.stdin.end();
});
const stop = (child) => {
  if (!child || child.exitCode !== null) return;
  if (isWin) spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
  else { try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); } }
};
ipcMain.on("kill", (_e, id) => stop(children.get(id)));

function createWindow() {
  const win = new BrowserWindow({
    width: 1480, height: 920, minWidth: 900, minHeight: 600,
    title: "Image-Gen Sketch Workflow", backgroundColor: "#141415", autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
  });
  // The window only ever shows the app's own page. Links open in the browser.
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith("https://")) shell.openExternal(url); return { action: "deny" }; });
  win.loadFile(path.join(__dirname, "app", "index.html"));
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", () => { for (const child of children.values()) stop(child); });
