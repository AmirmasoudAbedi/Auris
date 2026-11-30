const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("aurisAPI", {
  search: (q) => ipcRenderer.invoke("search:music", q),
  lyricsSearch: (q) => ipcRenderer.invoke("search:lyrics", q),
  getLyrics: (d) => ipcRenderer.invoke("lyrics:get", d),
  rss: (u) => ipcRenderer.invoke("rss:get", u),
  download: (d) => ipcRenderer.invoke("download:track", d),
  downloadAlbum: (d) => ipcRenderer.invoke("download:album", d),
  stream: (d) => ipcRenderer.invoke("stream:track", d),
  getAlbum: (id) => ipcRenderer.invoke("get:album", id),
  getArtist: (id) => ipcRenderer.invoke("get:artist", id),

  bookmarkAdd: (t) => ipcRenderer.invoke("bookmark:add", t),
  bookmarkRemove: (id) => ipcRenderer.invoke("bookmark:remove", id),
  bookmarkList: () => ipcRenderer.invoke("bookmark:list"),
  bookmarkClear: () => ipcRenderer.invoke("bookmarks:clear"),
  followAdd: (a) => ipcRenderer.invoke("follow:add", a),
  followRemove: (id) => ipcRenderer.invoke("follow:remove", id),
  followList: () => ipcRenderer.invoke("follow:list"),
  followClear: () => ipcRenderer.invoke("follows:clear"),

  getProfile: () => ipcRenderer.invoke("profile:get"),
  setProfile: (d) => ipcRenderer.invoke("profile:set", d),
  profileReset: () => ipcRenderer.invoke("profile:reset"),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSettings: (d) => ipcRenderer.invoke("settings:set", d),

  recentList: () => ipcRenderer.invoke("recent:list"),
  recentPush: (q) => ipcRenderer.invoke("recent:push", q),
  recentsList: () => ipcRenderer.invoke("recents:list"),
  recentsAdd: (t) => ipcRenderer.invoke("recents:add", t),
  recentsClear: () => ipcRenderer.invoke("recents:clear"),
  clearCache: () => ipcRenderer.invoke("cache:clear"),
  cacheStats: () => ipcRenderer.invoke("cache:stats"),

  logPlay: (t) => ipcRenderer.invoke("play:log", t),
  getStats: () => ipcRenderer.invoke("stats:get"),

  playlistList: () => ipcRenderer.invoke("playlist:list"),
  playlistCreate: (n) => ipcRenderer.invoke("playlist:create", n),
  playlistRename: (d) => ipcRenderer.invoke("playlist:rename", d),
  playlistDelete: (id) => ipcRenderer.invoke("playlist:delete", id),
  playlistTracks: (id) => ipcRenderer.invoke("playlist:tracks", id),
  playlistAdd: (d) => ipcRenderer.invoke("playlist:add", d),
  playlistAddMany: (d) => ipcRenderer.invoke("playlist:addMany", d),
  playlistRemove: (d) => ipcRenderer.invoke("playlist:remove", d),
  playlistReorder: (ids) => ipcRenderer.invoke("playlist:reorder", ids),
  playlistReorderTracks: (d) => ipcRenderer.invoke("playlist:reorderTracks", d),

  onProgress: (cb) => {
    const l = (_, d) => cb(d);
    ipcRenderer.on("download:progress", l);
    return () => ipcRenderer.removeListener("download:progress", l);
  },
  onMediaKey: (cb) => {
    const l = (_, k) => cb(k);
    ipcRenderer.on("media:key", l);
    return () => ipcRenderer.removeListener("media:key", l);
  },

  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:isMaximized"),
});
