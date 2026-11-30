const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  Menu,
  globalShortcut,
} = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const http = require("http");
const { spawn } = require("child_process");
const YTDlpWrap = require("yt-dlp-wrap").default;
const { SocksProxyAgent } = require("socks-proxy-agent");
const nodeFetch = require("node-fetch");
const Database = require("better-sqlite3");

const activeDownloads = new Map();

// Prefer userData (outside the installer) so cookies can be refreshed without repacking
const COOKIES_FILE =
  [
    path.join(app.getPath("userData"), "cookies.txt"),
    path.join(app.getAppPath(), "cookies.txt"),
  ].find((p) => {
    try {
      return fs.existsSync(p);
    } catch (e) {
      return false;
    }
  }) || path.join(app.getPath("userData"), "cookies.txt");
const hasCookies = fs.existsSync(COOKIES_FILE);

process.on("uncaughtException", (e) => console.error("[uncaught]", e.message));
process.on("unhandledRejection", (e) =>
  console.error("[unhandled]", e && e.message ? e.message : e),
);

const envPath = app.isPackaged
  ? path.join(process.resourcesPath, ".env")
  : path.join(__dirname, ".env");
if (fs.existsSync(envPath)) require("dotenv").config({ path: envPath });
else require("dotenv").config();

const searchCache = new Map();
const CACHE_MAX = 40;
const CACHE_TTL = 10 * 60 * 1000;
const PROXY_URL = process.env.SOCKS_PROXY || "socks5://127.0.0.1:10808";
const PROXY_ARG = PROXY_URL.replace("socks5://", "socks5h://");
const proxyAgent = new SocksProxyAgent(PROXY_URL);
const GENIUS_API_KEY = process.env.GENIUS_ACCESS_TOKEN;

let ytDlp = null,
  ytDlpPath = null,
  mainWindow = null,
  db = null;
let filePort = 0;
const streamCacheDir = () => path.join(app.getPath("userData"), "stream-cache");

// =====================================================
// Check if ffmpeg is available
// =====================================================
function checkFFmpeg() {
  return new Promise((resolve) => {
    const p = spawn("ffmpeg", ["-version"]);
    p.on("close", (code) => resolve(code === 0));
    p.on("error", () => resolve(false));
  });
}

let hasFFmpeg = false;

// =====================================================
// LOCAL FILE SERVER
// =====================================================
const MIME = {
  ".m4a": "audio/mp4",
  ".webm": "audio/webm",
  ".opus": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".mp4": "audio/mp4",
};

function serveFile(p, req, res) {
  const stat = fs.statSync(p);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader(
    "Content-Type",
    MIME[path.extname(p).toLowerCase()] || "audio/mp4",
  );
  res.setHeader("Access-Control-Allow-Origin", "*");
  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
    if (isNaN(start) || start >= stat.size) start = 0;
    if (isNaN(end) || end >= stat.size) end = stat.size - 1;
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
    res.setHeader("Content-Length", end - start + 1);
    fs.createReadStream(p, { start, end }).pipe(res);
  } else {
    res.setHeader("Content-Length", stat.size);
    fs.createReadStream(p).pipe(res);
  }
  req.on("close", () => {
    try {
      res.destroy();
    } catch (e) {}
  });
}

function startFileServer() {
  const server = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, "http://127.0.0.1");
      const dir = streamCacheDir();
      if (u.pathname === "/file") {
        const p = u.searchParams.get("p");
        if (!p || !p.startsWith(dir) || !fs.existsSync(p)) {
          res.statusCode = 404;
          res.end("nf");
          return;
        }
        serveFile(p, req, res);
        return;
      }
      res.statusCode = 404;
      res.end("nf");
    } catch (e) {
      res.statusCode = 500;
      res.end("err");
    }
  });
  server.listen(0, "127.0.0.1", () => {
    filePort = server.address().port;
    console.log("[file-server] on port", filePort);
  });
}

const fileUrl = (f) =>
  `http://127.0.0.1:${filePort}/file?p=${encodeURIComponent(f)}`;

function findCached(base) {
  for (const ext of [".m4a", ".webm", ".opus", ".mp3", ".mp4"]) {
    const f = base + ext;
    try {
      if (fs.existsSync(f) && fs.statSync(f).size > 10000) return f;
    } catch (e) {}
  }
  return null;
}

// =====================================================
// Helpers
// =====================================================
async function withRetry(fn, maxRetries = 5, baseDelay = 1500) {
  let last;
  for (let i = 1; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (
        e.message &&
        (e.message.includes("INVALID_API_KEY") ||
          e.message.includes("NO_API_KEY"))
      )
        throw e;
      if (i === maxRetries) break;
      await new Promise((r) => setTimeout(r, baseDelay * Math.pow(1.5, i - 1)));
    }
  }
  throw last;
}

function ytDlpReleaseUrl() {
  const p = os.platform();
  if (p === "win32")
    return "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe";
  if (p === "darwin")
    return "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos";
  return "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";
}

async function downloadYtDlpBinary(dest) {
  // Bypass strict SSL verification (Fixes 'unable to verify the first certificate' with proxies)
  const originalTls = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

  try {
    const res = await nodeFetch(ytDlpReleaseUrl(), {
      agent: proxyAgent,
      timeout: 60000,
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.buffer();
    if (!buf || buf.length < 100000) throw new Error("Invalid download");
    fs.writeFileSync(dest, buf);
  } finally {
    if (originalTls !== undefined) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalTls;
    } else {
      delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    }
  }
}

async function ensureYtDlp() {
  let needsUpdate = !fs.existsSync(ytDlpPath);

  if (!needsUpdate) {
    try {
      const stats = fs.statSync(ytDlpPath);
      const fileAge = Date.now() - stats.mtimeMs;
      const ONE_DAY = 24 * 60 * 60 * 1000;
      if (fileAge > ONE_DAY) needsUpdate = true;
    } catch (e) {
      needsUpdate = true;
    }
  }

  if (needsUpdate) {
    try {
      console.log("[yt-dlp] Downloading latest binary from GitHub...");
      const tmp = ytDlpPath + ".tmp";
      await downloadYtDlpBinary(tmp);
      try {
        if (fs.existsSync(ytDlpPath)) {
          const old = ytDlpPath + ".old";
          if (fs.existsSync(old)) fs.unlinkSync(old);
          try {
            fs.renameSync(ytDlpPath, old);
          } catch (e) {
            /* ignore */
          }
        }
        fs.renameSync(tmp, ytDlpPath);
        if (os.platform() !== "win32") fs.chmodSync(ytDlpPath, 0o755);
        console.log("[yt-dlp] Successfully downloaded and replaced.");
      } catch (renameErr) {
        console.warn("[yt-dlp] Could not overwrite binary:", renameErr.message);
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      }
    } catch (downloadErr) {
      console.error("[yt-dlp] Download failed:", downloadErr.message);
    }
  }
}

function initDatabase() {
  const p = path.join(app.getPath("userData"), "auris.db");
  db = new Database(p);
  db.exec(
    `CREATE TABLE IF NOT EXISTS bookmarks (id TEXT PRIMARY KEY, title TEXT NOT NULL, artist TEXT NOT NULL, album TEXT, image TEXT, duration TEXT, durationMs INTEGER, previewUrl TEXT, source TEXT DEFAULT 'itunes', addedAt INTEGER DEFAULT (strftime('%s','now')))`,
  );
  db.exec(
    `CREATE TABLE IF NOT EXISTS follows (id TEXT PRIMARY KEY, name TEXT NOT NULL, image TEXT, genre TEXT, addedAt INTEGER DEFAULT (strftime('%s','now')))`,
  );
  db.exec(
    `CREATE TABLE IF NOT EXISTS plays (id INTEGER PRIMARY KEY AUTOINCREMENT, trackId TEXT, title TEXT, artist TEXT, image TEXT, durationMs INTEGER, ts INTEGER DEFAULT (strftime('%s','now')))`,
  );
  db.exec(
    `CREATE TABLE IF NOT EXISTS playlists (id TEXT PRIMARY KEY, name TEXT, pos INTEGER DEFAULT 0, createdAt INTEGER DEFAULT (strftime('%s','now')))`,
  );
  db.exec(
    `CREATE TABLE IF NOT EXISTS playlist_tracks (pid TEXT, tid TEXT, data TEXT, pos INTEGER, PRIMARY KEY(pid,tid))`,
  );
  try {
    db.prepare("ALTER TABLE playlists ADD COLUMN pos INTEGER DEFAULT 0").run();
  } catch (e) {}
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    backgroundColor: "#000",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  mainWindow.webContents.session
    .setProxy({ proxyRules: PROXY_URL, proxyBypassRules: "<local>" })
    .catch(() => {});
  mainWindow.loadFile("renderer/index.html");
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => (mainWindow = null));
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);

  let ytDlpName = "yt-dlp";
  if (os.platform() === "win32") ytDlpName = "yt-dlp.exe";
  else if (os.platform() === "darwin") ytDlpName = "yt-dlp_macos";

  // Strictly use userData to guarantee latest version from GitHub is used
  ytDlpPath = path.join(app.getPath("userData"), ytDlpName);
  console.log("[yt-dlp] Target binary path:", ytDlpPath);

  await ensureYtDlp().catch((e) => console.error("[yt-dlp] Ensure failed:", e));

  ytDlp = new YTDlpWrap(ytDlpPath);
  fs.mkdirSync(streamCacheDir(), { recursive: true });
  initDatabase();
  startFileServer();
  createWindow();

  hasFFmpeg = await checkFFmpeg();
  console.log("[ffmpeg] available:", hasFFmpeg);
  if (!hasFFmpeg) {
    console.warn(
      "[ffmpeg] WARNING: ffmpeg not found. Format merging will fail.",
    );
    console.warn(
      "[ffmpeg] Install ffmpeg or add it to PATH for best compatibility.",
    );
  }

  try {
    globalShortcut.register("MediaPlayPause", () =>
      mainWindow?.webContents.send("media:key", "toggle"),
    );
    globalShortcut.register("MediaNextTrack", () =>
      mainWindow?.webContents.send("media:key", "next"),
    );
    globalShortcut.register("MediaPreviousTrack", () =>
      mainWindow?.webContents.send("media:key", "prev"),
    );
  } catch (e) {}
});

app.on("will-quit", () => globalShortcut.unregisterAll());
app.on("window-all-closed", () => process.platform !== "darwin" && app.quit());
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:maximize", () =>
  mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize(),
);
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.handle("window:isMaximized", () => mainWindow?.isMaximized() || false);

// =====================
// Profile / Settings / Recents
// =====================
const profilePath = () => path.join(app.getPath("userData"), "profile.json");
const settingsPath = () => path.join(app.getPath("userData"), "settings.json");
const recentsPath = () => path.join(app.getPath("userData"), "recents.json");
const readJSON = (p, d) => {
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) {}
  return d;
};

ipcMain.handle("profile:get", () => readJSON(profilePath(), null));
ipcMain.handle("profile:set", (_e, d) => {
  fs.writeFileSync(profilePath(), JSON.stringify(d, null, 2));
  return true;
});
ipcMain.handle("profile:reset", () => {
  try {
    if (fs.existsSync(profilePath())) fs.unlinkSync(profilePath());
  } catch (e) {}
  return true;
});

ipcMain.handle("settings:get", () =>
  readJSON(settingsPath(), { theme: "dark", accent: "green", fade: true }),
);
ipcMain.handle("settings:set", (_e, d) => {
  const cur = readJSON(settingsPath(), {});
  const merged = { ...cur, ...d };
  fs.writeFileSync(settingsPath(), JSON.stringify(merged, null, 2));
  return merged;
});

ipcMain.handle(
  "recent:list",
  () => readJSON(settingsPath(), {}).recentSearches || [],
);
ipcMain.handle("recent:push", (_e, q) => {
  const cur = readJSON(settingsPath(), {});
  cur.recentSearches = [
    q,
    ...(cur.recentSearches || []).filter((x) => x !== q),
  ].slice(0, 8);
  fs.writeFileSync(settingsPath(), JSON.stringify(cur, null, 2));
  return cur.recentSearches;
});
ipcMain.handle("recents:list", () => readJSON(recentsPath(), []));
ipcMain.handle("recents:add", (_e, t) => {
  let arr = readJSON(recentsPath(), []);
  arr = arr.filter((x) => x.id !== t.id);
  arr.unshift(t);
  fs.writeFileSync(recentsPath(), JSON.stringify(arr.slice(0, 12)));
  return true;
});
ipcMain.handle("recents:clear", () => {
  try {
    if (fs.existsSync(recentsPath())) fs.unlinkSync(recentsPath());
  } catch (e) {}
  return true;
});

ipcMain.handle("cache:clear", () => {
  try {
    const dir = streamCacheDir();
    for (const f of fs.readdirSync(dir))
      fs.rmSync(path.join(dir, f), { force: true });
  } catch (e) {}
  return true;
});
ipcMain.handle("cache:stats", () => {
  try {
    const dir = streamCacheDir();
    let size = 0,
      count = 0;
    for (const f of fs.readdirSync(dir)) {
      const s = fs.statSync(path.join(dir, f));
      size += s.size;
      count++;
    }
    return { size, count };
  } catch (e) {
    return { size: 0, count: 0 };
  }
});
ipcMain.handle("bookmarks:clear", () => {
  try {
    db.prepare("DELETE FROM bookmarks").run();
  } catch (e) {}
  return true;
});
ipcMain.handle("follows:clear", () => {
  try {
    db.prepare("DELETE FROM follows").run();
  } catch (e) {}
  return true;
});

// =====================
// Stats
// =====================
ipcMain.handle("play:log", (_e, t) => {
  try {
    db.prepare(
      "INSERT INTO plays (trackId,title,artist,image,durationMs) VALUES (?,?,?,?,?)",
    ).run(t.id || "", t.title, t.artist, t.image || "", t.durationMs || 0);
  } catch (e) {}
  return true;
});
ipcMain.handle("stats:get", () => {
  try {
    return {
      topArtists: db
        .prepare(
          "SELECT artist, COUNT(*) c, SUM(durationMs) ms FROM plays GROUP BY artist ORDER BY c DESC LIMIT 8",
        )
        .all(),
      topTracks: db
        .prepare(
          "SELECT title, artist, image, COUNT(*) c FROM plays GROUP BY title, artist ORDER BY c DESC LIMIT 10",
        )
        .all(),
      totals: db
        .prepare(
          "SELECT COUNT(*) plays, COALESCE(SUM(durationMs),0) ms FROM plays",
        )
        .get(),
    };
  } catch (e) {
    return { topArtists: [], topTracks: [], totals: { plays: 0, ms: 0 } };
  }
});

// =====================
// Playlists
// =====================
ipcMain.handle("playlist:list", () => {
  try {
    return db
      .prepare(
        "SELECT p.*, (SELECT COUNT(*) FROM playlist_tracks t WHERE t.pid=p.id) cnt FROM playlists p ORDER BY p.pos, p.createdAt",
      )
      .all();
  } catch (e) {
    return [];
  }
});
ipcMain.handle("playlist:create", (_e, name) => {
  const id = "pl" + Date.now();
  const pos = db
    .prepare("SELECT COALESCE(MAX(pos),0)+1 m FROM playlists")
    .get().m;
  db.prepare("INSERT INTO playlists (id,name,pos) VALUES (?,?,?)").run(
    id,
    name,
    pos,
  );
  return id;
});
ipcMain.handle("playlist:rename", (_e, { id, name }) => {
  db.prepare("UPDATE playlists SET name=? WHERE id=?").run(name, id);
  return true;
});
ipcMain.handle("playlist:delete", (_e, id) => {
  db.prepare("DELETE FROM playlists WHERE id=?").run(id);
  db.prepare("DELETE FROM playlist_tracks WHERE pid=?").run(id);
  return true;
});
ipcMain.handle("playlist:tracks", (_e, id) =>
  db
    .prepare("SELECT data FROM playlist_tracks WHERE pid=? ORDER BY pos")
    .all(id)
    .map((r) => JSON.parse(r.data)),
);
ipcMain.handle("playlist:add", (_e, { pid, track }) => {
  const max = db
    .prepare("SELECT COALESCE(MAX(pos),0)+1 m FROM playlist_tracks WHERE pid=?")
    .get(pid).m;
  try {
    db.prepare(
      "INSERT OR REPLACE INTO playlist_tracks (pid,tid,data,pos) VALUES (?,?,?,?)",
    ).run(pid, track.id, JSON.stringify(track), max);
  } catch (e) {}
  return true;
});
ipcMain.handle("playlist:addMany", (_e, { pid, tracks }) => {
  let pos = db
    .prepare("SELECT COALESCE(MAX(pos),0)+1 m FROM playlist_tracks WHERE pid=?")
    .get(pid).m;
  for (const t of tracks) {
    db.prepare(
      "INSERT OR REPLACE INTO playlist_tracks (pid,tid,data,pos) VALUES (?,?,?,?)",
    ).run(pid, t.id, JSON.stringify(t), pos++);
  }
  return true;
});
ipcMain.handle("playlist:remove", (_e, { pid, tid }) => {
  db.prepare("DELETE FROM playlist_tracks WHERE pid=? AND tid=?").run(pid, tid);
  return true;
});
ipcMain.handle("playlist:reorder", (_e, ids) => {
  ids.forEach((id, i) =>
    db.prepare("UPDATE playlists SET pos=? WHERE id=?").run(i, id),
  );
  return true;
});
ipcMain.handle("playlist:reorderTracks", (_e, { pid, tids }) => {
  tids.forEach((tid, i) =>
    db
      .prepare("UPDATE playlist_tracks SET pos=? WHERE pid=? AND tid=?")
      .run(i, pid, tid),
  );
  return true;
});

// =====================
// Shared helpers
// =====================
function parseLRC(lrc) {
  if (!lrc) return null;
  const out = [];
  const re = /\[(\d+):(\d+(?:\.\d+)?)\](.*)/g;
  let m;
  while ((m = re.exec(lrc)) !== null)
    out.push({
      time: parseInt(m[1]) * 60 + parseFloat(m[2]),
      text: m[3].trim(),
    });
  out.sort((a, b) => a.time - b.time);
  return out.length ? out : null;
}
const getCached = (k) => {
  const c = searchCache.get(k);
  if (c && Date.now() - c.ts < CACHE_TTL) return c.data;
  searchCache.delete(k);
  return null;
};
const setCached = (k, v) => {
  if (searchCache.size >= CACHE_MAX)
    searchCache.delete(searchCache.keys().next().value);
  searchCache.set(k, { data: v, ts: Date.now() });
};
async function fetchWithProxy(url, options = {}) {
  return withRetry(
    async () => {
      // Apply same SSL bypass for API calls over proxy
      const originalTls = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
      try {
        return await nodeFetch(url, {
          ...options,
          agent: proxyAgent,
          timeout: 30000,
        });
      } finally {
        if (originalTls !== undefined) {
          process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalTls;
        } else {
          delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
        }
      }
    },
    5,
    1500,
  );
}
function upscaleArt(u) {
  return u
    ? u.replace("100x100bb", "1200x1200bb").replace("100x100", "1200x1200bb")
    : "";
}
function formatDuration(ms) {
  if (!ms) return "0:00";
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
function cleanTrackTitle(t) {
  return t
    ? t
        .replace(
          /\s*\([^)]*(official|lyric|audio|video|mv|hd|hq|4k)[^)]*\)/gi,
          "",
        )
        .replace(
          /\s*\[[^\]]*(official|lyric|audio|video|mv|hd|hq|4k)[^\]]*\]/gi,
          "",
        )
        .replace(/\s+\b(hd|hq|4k|mv)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}
function sanitizeHighlight(h) {
  return h
    ? h
        .replace(/<(?!\/?em\b)[^>]*>/gi, "")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/&lt;em&gt;/g, "<em>")
        .replace(/&lt;\/em&gt;/g, "</em>")
    : "";
}

function execYtDlp(args) {
  return new Promise((resolve, reject) => {
    if (!ytDlpPath) return reject(new Error("yt-dlp not ready"));
    let stdout = "",
      stderr = "";
    const p = spawn(ytDlpPath, args);
    p.stdout.on("data", (d) => (stdout += d.toString()));
    p.stderr.on("data", (d) => (stderr += d.toString()));
    p.on("close", (c) =>
      c === 0 ? resolve(stdout) : reject(new Error(stderr || `exit ${c}`)),
    );
    p.on("error", reject);
  });
}

ipcMain.handle("rss:get", async (_e, url) => {
  const r = await fetchWithProxy(url);
  if (!r.ok) throw new Error(`RSS ${r.status}`);
  return r.json();
});

ipcMain.handle("lyrics:get", async (_e, { title, artist }) => {
  const key = `lrc:${title}::${artist}`.toLowerCase();
  const cached = getCached(key);
  if (cached) return cached;
  try {
    let data = null;
    const getRes = await fetchWithProxy(
      `https://lrclib.net/api/get?${new URLSearchParams({ artist_name: artist, track_name: title })}`,
    );
    if (getRes.ok) data = await getRes.json();
    if (!data || (!data.syncedLyrics && !data.plainLyrics)) {
      const sRes = await fetchWithProxy(
        `https://lrclib.net/api/search?${new URLSearchParams({ q: `${title} ${artist}` })}`,
      );
      if (sRes.ok) {
        const arr = await sRes.json();
        if (Array.isArray(arr) && arr.length) data = arr[0];
      }
    }
    const out =
      data && (data.syncedLyrics || data.plainLyrics)
        ? {
            synced: parseLRC(data.syncedLyrics),
            plain: data.plainLyrics || null,
          }
        : { synced: null, plain: null };
    setCached(key, out);
    return out;
  } catch (e) {
    return { synced: null, plain: null };
  }
});

async function findBestYouTubeMatch(title, artist, durationMs) {
  const clean = cleanTrackTitle(title);
  try {
    const args = [
      "--flat-playlist",
      "-J",
      "--proxy",
      PROXY_ARG,
      "--extractor-args",
      "youtube:player_client=mediaconnect",
      "--no-check-certificates",
      "--socket-timeout",
      "30",
      "--user-agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    ];

    if (hasCookies) {
      args.push("--cookies", COOKIES_FILE);
    }

    args.push(`ytsearch8:${clean} ${artist}`);

    console.log("[search] running:", args.join(" ").slice(-100));

    const stdout = await execYtDlp(args);
    console.log("[search] stdout length:", stdout.length);

    if (!stdout || stdout.length < 10) {
      console.error("[search] empty stdout");
      return null;
    }

    let parsed;
    try {
      parsed = JSON.parse(stdout);
    } catch (e) {
      console.error("[search] JSON parse failed:", e.message);
      console.error("[search] raw output:", stdout.slice(0, 500));
      return null;
    }

    const entries = parsed.entries || [];
    console.log("[search] found", entries.length, "entries");
    if (!entries.length) return null;

    const tl = clean.toLowerCase(),
      al = artist.toLowerCase();
    const aw = al.split(/\s+/).filter((w) => w.length > 2);
    let best = null,
      bs = -Infinity;

    for (const e of entries) {
      let s = 0;
      const vt = (e.title || "").toLowerCase();
      const ch = (e.uploader || e.channel || "").toLowerCase();

      if (vt.includes(tl)) s += 40;
      else {
        const tw = tl.split(/\s+/).filter((w) => w.length > 2);
        s +=
          (tw.filter((w) => vt.includes(w)).length / Math.max(tw.length, 1)) *
          25;
      }

      if (vt.includes(al) || ch.includes(al)) s += 30;
      else {
        s +=
          (aw.filter((w) => vt.includes(w) || ch.includes(w)).length /
            Math.max(aw.length, 1)) *
          15;
      }

      if (durationMs && e.duration) {
        const d = Math.abs(e.duration - durationMs / 1000);
        if (d <= 5) s += 35;
        else if (d <= 15) s += 22;
        else if (d <= 30) s += 10;
        else s -= 20;
      }

      if (
        /\b(live|remix|cover|karaoke|slowed|sped|reverb|acoustic|instrumental)\b/i.test(
          vt,
        )
      ) {
        s -= 20;
      }

      if (s > bs) {
        bs = s;
        best = e;
      }
    }

    console.log("[search] best score:", bs, "id:", best?.id || best?.url);
    return best ? best.id || best.url : null;
  } catch (e) {
    console.error("[search] error:", e.message);
    return null;
  }
}

// =====================
// Search / lookups
// =====================
ipcMain.handle("search:music", async (_e, q) => {
  q = q.trim();
  if (!q) return { artists: [], albums: [], tracks: [] };
  const key = `music:${q.toLowerCase()}`;
  const cached = getCached(key);
  if (cached) return cached;
  try {
    const res = await fetchWithProxy(
      `https://itunes.apple.com/search?${new URLSearchParams({ term: q, entity: "song,album,musicArtist", limit: "50" })}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) throw new Error(`iTunes ${res.status}`);
    const { results = [] } = await res.json();
    const out = { artists: [], albums: [], tracks: [] };
    for (const r of results) {
      if (r.wrapperType === "artist")
        out.artists.push({
          id: String(r.artistId),
          name: r.artistName,
          genre: r.primaryGenreName || "",
          image: upscaleArt(r.artworkUrl100),
        });
      else if (r.wrapperType === "collection")
        out.albums.push({
          id: String(r.collectionId),
          title: r.collectionName,
          artist: r.artistName,
          image: upscaleArt(r.artworkUrl100),
          year: r.releaseDate ? new Date(r.releaseDate).getFullYear() : "",
          trackCount: r.trackCount,
          genre: r.primaryGenreName,
          explicit: r.collectionExplicitness === "explicit",
        });
      else if (r.wrapperType === "track")
        out.tracks.push({
          id: String(r.trackId),
          title: r.trackName,
          artist: r.artistName,
          album: r.collectionName,
          image: upscaleArt(r.artworkUrl100),
          duration: formatDuration(r.trackTimeMillis),
          durationMs: r.trackTimeMillis,
          explicit: r.trackExplicitness === "explicit",
          previewUrl: r.previewUrl,
          source: "itunes",
        });
    }
    setCached(key, out);
    return out;
  } catch (e) {
    throw new Error(e.message);
  }
});

ipcMain.handle("search:lyrics", async (_e, q) => {
  q = q.trim();
  if (!q) return [];
  if (!GENIUS_API_KEY) throw new Error("NO_API_KEY");
  const key = `genius:${q.toLowerCase()}`;
  const cached = getCached(key);
  if (cached) return cached;
  try {
    const res = await fetchWithProxy(
      `https://api.genius.com/search?q=${encodeURIComponent(q)}`,
      { headers: { Authorization: `Bearer ${GENIUS_API_KEY}` } },
    );
    if (res.status === 401 || res.status === 403)
      throw new Error("INVALID_API_KEY");
    if (!res.ok) throw new Error(`Genius ${res.status}`);
    const data = await res.json();
    const results = (data.response?.hits || [])
      .filter((h) => h.type === "song")
      .slice(0, 20)
      .map((hit) => {
        const s = hit.result;
        let hl = "";
        if (hit.highlights?.length) {
          const lh = hit.highlights.find((x) => x.property === "lyrics");
          if (lh?.snippet) hl = sanitizeHighlight(lh.snippet);
        }
        return {
          id: String(s.id),
          title: s.title,
          artist: s.primary_artist?.name || "Unknown Artist",
          album: s.album?.name || "",
          image: s.song_art_image_thumbnail_url || "",
          lyricsUrl: s.url,
          highlight: hl,
          source: "genius",
        };
      });
    setCached(key, results);
    return results;
  } catch (e) {
    throw new Error(e.message);
  }
});

ipcMain.handle("get:album", async (_e, id) => {
  const r = await fetchWithProxy(
    `https://itunes.apple.com/lookup?id=${id}&entity=song`,
  );
  const d = await r.json();
  if (!d.results?.length) throw new Error("Album not found");
  const a = d.results[0];
  return {
    id: String(a.collectionId),
    title: a.collectionName,
    artist: a.artistName,
    image: upscaleArt(a.artworkUrl100),
    year: a.releaseDate ? new Date(a.releaseDate).getFullYear() : "",
    genre: a.primaryGenreName,
    tracks: d.results.slice(1).map((t) => ({
      id: String(t.trackId),
      title: t.trackName,
      artist: t.artistName,
      album: t.collectionName,
      image: upscaleArt(t.artworkUrl100 || a.artworkUrl100),
      duration: formatDuration(t.trackTimeMillis),
      durationMs: t.trackTimeMillis,
      explicit: t.trackExplicitness === "explicit",
      trackNumber: t.trackNumber,
      previewUrl: t.previewUrl,
      source: "itunes",
    })),
  };
});

ipcMain.handle("get:artist", async (_e, id) => {
  const [t, a] = await Promise.all([
    fetchWithProxy(
      `https://itunes.apple.com/lookup?id=${id}&entity=song&limit=20`,
    ).then((r) => r.json()),
    fetchWithProxy(
      `https://itunes.apple.com/lookup?id=${id}&entity=album&limit=10`,
    ).then((r) => r.json()),
  ]);
  const ai = t.results?.[0] || a.results?.[0];
  if (!ai) throw new Error("Artist not found");
  return {
    id: String(ai.artistId),
    name: ai.artistName,
    image: upscaleArt(ai.artworkUrl100),
    genre: ai.primaryGenreName,
    topSongs: t.results.slice(1).map((s) => ({
      id: String(s.trackId),
      title: s.trackName,
      artist: s.artistName,
      album: s.collectionName,
      image: upscaleArt(s.artworkUrl100 || ai.artworkUrl100),
      duration: formatDuration(s.trackTimeMillis),
      durationMs: s.trackTimeMillis,
      explicit: s.trackExplicitness === "explicit",
      previewUrl: s.previewUrl,
      source: "itunes",
    })),
    albums: a.results.slice(1).map((x) => ({
      id: String(x.collectionId),
      title: x.collectionName,
      artist: x.artistName,
      image: upscaleArt(x.artworkUrl100),
      year: x.releaseDate ? new Date(x.releaseDate).getFullYear() : "",
      trackCount: x.trackCount,
      genre: x.primaryGenreName,
      releaseDate: x.releaseDate,
    })),
  };
});

// =====================================================
// STREAM — yt-dlp with proper format selection
// =====================================================
async function downloadStream(event, track) {
  const dir = streamCacheDir();
  fs.mkdirSync(dir, { recursive: true });
  const safe = `${track.artist} - ${track.title}`
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  const base = path.join(dir, safe);
  const downloadKey = `${track.artist}::${track.title}`;

  let file = findCached(base);
  if (file) {
    console.log("[stream] cache hit");
    return { success: true, url: fileUrl(file), isPreview: false };
  }

  if (activeDownloads.has(downloadKey)) {
    console.log("[stream] already downloading, waiting:", track.title);
    return await activeDownloads.get(downloadKey);
  }

  console.log("[stream] starting download:", track.title);

  const downloadPromise = (async () => {
    try {
      console.log("[stream] searching YouTube...");
      const v = await findBestYouTubeMatch(
        track.title,
        track.artist,
        track.durationMs,
      );
      if (!v) {
        console.log("[stream] no YouTube match");
        if (track.previewUrl)
          return { success: true, url: track.previewUrl, isPreview: true };
        return { success: false, error: "No matching YouTube video" };
      }
      console.log("[stream] video:", v);

      const args = [
        `https://www.youtube.com/watch?v=${v}`,
        "--proxy",
        PROXY_ARG,
        ...(hasCookies ? ["--cookies", COOKIES_FILE] : []),
        "-f",
        "ba/b",
        "-x",
        "--audio-format",
        "m4a",
        "--extractor-args",
        "youtube:player_client=mediaconnect",
        "--no-playlist",
        "--no-warnings",
        "--no-check-certificates",
        "--user-agent",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        "--socket-timeout",
        "30",
        "--retries",
        "3",
        "--fragment-retries",
        "10",
        "-o",
        `${base}.%(ext)s`,
      ];

      const strat = { name: "yt-dlp:audio_extract", args };
      const r = await runYtDlpStrategy(strat, event, track, dir, base, safe);
      if (r.ok)
        return { success: true, url: fileUrl(r.file), isPreview: false };

      console.log("[stream] yt-dlp failed → iTunes preview");
      if (track.previewUrl)
        return { success: true, url: track.previewUrl, isPreview: true };
      return { success: false, error: "All download methods failed" };
    } catch (err) {
      console.error("[stream] unexpected error:", err);
      if (track.previewUrl)
        return { success: true, url: track.previewUrl, isPreview: true };
      return { success: false, error: err.message };
    } finally {
      activeDownloads.delete(downloadKey);
    }
  })();

  activeDownloads.set(downloadKey, downloadPromise);
  return await downloadPromise;
}

function runYtDlpStrategy(strategy, event, track, dir, base, safe) {
  return new Promise((resolve) => {
    console.log(`[yt-dlp] trying: ${strategy.name}`);
    const p = ytDlp.exec(strategy.args);
    let lastUpdate = 0;
    p.on("progress", (pr) => {
      const now = Date.now();
      if (now - lastUpdate >= 300) {
        lastUpdate = now;
        event.sender.send("stream:progress", {
          id: track.id,
          percent: Math.round(pr.percent || 0),
        });
      }
    });
    p.on("close", (code) => {
      if (code !== 0) {
        console.error(`[yt-dlp] ${strategy.name} failed (exit ${code})`);
        try {
          for (const f of fs.readdirSync(dir)) {
            if (
              f.startsWith(safe) &&
              (f.endsWith(".part") || f.includes(".tmp"))
            ) {
              fs.rmSync(path.join(dir, f), { force: true });
            }
          }
        } catch (e) {}
        return resolve({ ok: false });
      }
      const f = findCached(base);
      if (!f) return resolve({ ok: false });
      console.log(`[yt-dlp] ${strategy.name} ✓:`, f);
      resolve({ ok: true, file: f });
    });
    p.on("error", (err) => {
      console.error(`[yt-dlp] ${strategy.name} error:`, err.message);
      resolve({ ok: false });
    });
  });
}

ipcMain.handle("stream:track", async (event, track) => {
  console.log("[stream] request:", track.title, "-", track.artist);
  try {
    return await downloadStream(event, track);
  } catch (e) {
    console.error("[stream] error:", e.message);
    if (track.previewUrl)
      return { success: true, url: track.previewUrl, isPreview: true };
    return { success: false, error: e.message };
  }
});

// =====================
// Download (for manual downloads)
// =====================
async function downloadSingleTrack(
  event,
  { title, artist, durationMs, filePath, key, retryCount = 0 },
) {
  try {
    const v = await findBestYouTubeMatch(title, artist, durationMs);
    if (!v) throw new Error("No match");

    const p = ytDlp.exec([
      `https://www.youtube.com/watch?v=${v}`,
      "--proxy",
      PROXY_ARG,
      ...(hasCookies ? ["--cookies", COOKIES_FILE] : []),
      "-f",
      "ba/b",
      "-x",
      "--audio-format",
      "m4a",
      "--extractor-args",
      "youtube:player_client=mediaconnect",
      "--no-playlist",
      "--no-warnings",
      "--no-check-certificates",
      "--embed-thumbnail",
      "--embed-metadata",
      "--socket-timeout",
      "30",
      "--retries",
      "3",
      "--fragment-retries",
      "10",
      "-o",
      filePath,
    ]);

    let lu = 0;
    p.on("progress", (pr) => {
      const n = Date.now();
      if (n - lu >= 120) {
        lu = n;
        event.sender.send("download:progress", {
          id: key,
          percent: Math.round(pr.percent || 0),
          retry: retryCount,
        });
      }
    });
    return new Promise((resolve) => {
      let settled = false;
      const settle = (r) => {
        if (!settled) {
          settled = true;
          resolve(r);
        }
      };
      p.on("close", (c) => {
        if (c === 0) {
          event.sender.send("download:progress", {
            id: key,
            percent: 100,
            retry: retryCount,
          });
          settle({ success: true });
        } else if (retryCount < 5)
          setTimeout(
            () =>
              downloadSingleTrack(event, {
                title,
                artist,
                durationMs,
                filePath,
                key,
                retryCount: retryCount + 1,
              }).then(settle),
            1500 * Math.pow(1.5, retryCount),
          );
        else settle({ success: false, error: `Exit ${c}` });
      });
      p.on("error", (err) => {
        if (retryCount < 5)
          setTimeout(
            () =>
              downloadSingleTrack(event, {
                title,
                artist,
                durationMs,
                filePath,
                key,
                retryCount: retryCount + 1,
              }).then(settle),
            1500 * Math.pow(1.5, retryCount),
          );
        else settle({ success: false, error: err.message });
      });
    });
  } catch (e) {
    if (retryCount < 5) {
      await new Promise((r) => setTimeout(r, 1500 * Math.pow(1.5, retryCount)));
      return downloadSingleTrack(event, {
        title,
        artist,
        durationMs,
        filePath,
        key,
        retryCount: retryCount + 1,
      });
    }
    return { success: false, error: e.message };
  }
}

ipcMain.handle("download:track", async (event, d) => {
  const sn = `${d.artist} - ${d.title}`.replace(/[\\/:*?"<>|]/g, "_");
  const { filePath, canceled } = await dialog.showSaveDialog({
    title: "Save Track",
    defaultPath: `${sn}.m4a`,
    filters: [{ name: "Audio", extensions: ["m4a"] }],
  });
  if (canceled || !filePath) return { success: false, cancelled: true };
  return downloadSingleTrack(event, {
    ...d,
    filePath,
    key: `${d.title}::${d.artist}`,
    retryCount: 0,
  });
});

ipcMain.handle(
  "download:album",
  async (event, { tracks, albumTitle, artist }) => {
    const { filePaths, canceled } = await dialog.showOpenDialog({
      title: "Save Album",
      properties: ["openDirectory", "createDirectory"],
    });
    if (canceled || !filePaths.length)
      return { success: false, cancelled: true };
    const folder = path.join(
      filePaths[0],
      `${artist} - ${albumTitle}`.replace(/[\\/:*?"<>|]/g, "_"),
    );
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
    const results = await Promise.all(
      tracks.map((t, i) => {
        const fn = `${String(t.trackNumber || i + 1).padStart(2, "0")} - ${t.title.replace(/[\\/:*?"<>|]/g, "_")}.m4a`;
        return downloadSingleTrack(event, {
          ...t,
          filePath: path.join(folder, fn),
          key: `${t.title}::${t.artist}`,
          retryCount: 0,
        });
      }),
    );
    return { success: true, results };
  },
);

// =====================
// Bookmarks / Follows
// =====================
ipcMain.handle("bookmark:add", (_e, t) => {
  db.prepare(
    "INSERT OR REPLACE INTO bookmarks (id,title,artist,album,image,duration,durationMs,previewUrl,source) VALUES (?,?,?,?,?,?,?,?,?)",
  ).run(
    t.id,
    t.title,
    t.artist,
    t.album || "",
    t.image || "",
    t.duration || "",
    t.durationMs || 0,
    t.previewUrl || "",
    t.source || "itunes",
  );
  return true;
});
ipcMain.handle("bookmark:remove", (_e, id) => {
  db.prepare("DELETE FROM bookmarks WHERE id=?").run(id);
  return true;
});
ipcMain.handle("bookmark:list", () => {
  try {
    return db.prepare("SELECT * FROM bookmarks ORDER BY addedAt DESC").all();
  } catch (e) {
    return [];
  }
});
ipcMain.handle("follow:add", (_e, a) => {
  db.prepare(
    "INSERT OR REPLACE INTO follows (id,name,image,genre) VALUES (?,?,?,?)",
  ).run(a.id, a.name, a.image || "", a.genre || "");
  return true;
});
ipcMain.handle("follow:remove", (_e, id) => {
  db.prepare("DELETE FROM follows WHERE id=?").run(id);
  return true;
});
ipcMain.handle("follow:list", () => {
  try {
    return db.prepare("SELECT * FROM follows ORDER BY addedAt DESC").all();
  } catch (e) {
    return [];
  }
});
