const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// =====================================================
// SAFETY NET — auto-create missing elements (never crash)
// =====================================================
(function ensureElements() {
  const need = [
    ["player-eq", "div"],
    ["player-bar", "footer"],
    ["player-bookmark-btn", "button"],
    ["player-prev-btn", "button"],
    ["player-next-btn", "button"],
    ["player-lyrics-btn", "button"],
    ["player-expand-btn", "button"],
    ["player-close-btn", "button"],
    ["player-queue-btn", "button"],
    ["player-play-btn", "button"],
    ["player-art", "img"],
    ["player-title", "div"],
    ["player-artist", "div"],
    ["player-progress-fill", "div"],
    ["player-progress-bar", "div"],
    ["fsp-overlay", "div"],
    ["fsp-bg", "div"],
    ["fsp-art", "img"],
    ["fsp-artwork-glow", "div"],
    ["fsp-title", "h1"],
    ["fsp-artist", "p"],
    ["fsp-badge", "span"],
    ["fsp-play-btn", "button"],
    ["fsp-shuffle-btn", "button"],
    ["fsp-repeat-btn", "button"],
    ["fsp-prev-btn", "button"],
    ["fsp-next-btn", "button"],
    ["fsp-progress-bar", "div"],
    ["fsp-progress-fill", "div"],
    ["fsp-progress-thumb", "div"],
    ["fsp-time", "span"],
    ["fsp-duration", "span"],
    ["fsp-close-btn", "button"],
    ["fsp-lyrics", "div"],
    ["fsp-lyrics-body", "div"],
    ["fsp-lyrics-hide", "button"],
    ["fsp-lyrics-toggle", "button"],
    ["fsp-karaoke-btn", "button"],
    ["karaoke-overlay", "div"],
    ["karaoke-close", "button"],
    ["karaoke-artist", "div"],
    ["karaoke-line", "div"],
    ["karaoke-next", "div"],
    ["upnext-panel", "aside"],
    ["upnext-body", "div"],
    ["upnext-close", "button"],
    ["upnext-clear", "button"],
    ["toast-container", "div"],
    ["sidebar-pl-list", "div"],
    ["pl-create-btn", "button"],
    ["search-input", "input"],
    ["search-btn", "button"],
    ["tabs-container", "div"],
    ["results-container", "div"],
    ["main-content", "main"],
    ["app-layout", "div"],
    ["setup-overlay", "div"],
    ["audio-el", "audio"],
    ["nav-back", "button"],
    ["nav-forward", "button"],
    ["theme-quick-btn", "button"],
    ["theme-icon-moon", "span"],
    ["theme-icon-sun", "span"],
    ["btn-min", "button"],
    ["btn-max", "button"],
    ["btn-close", "button"],
    ["sidebar-user", "div"],
    ["sidebar-avatar", "div"],
    ["sidebar-user-name", "div"],
    ["sidebar-user-sub", "div"],
  ];
  for (const [id, tag] of need) {
    if (!document.getElementById(id)) {
      const el = document.createElement(tag);
      el.id = id;
      el.hidden = true;
      document.body.appendChild(el);
    }
  }
})();

const setupOverlay = $("#setup-overlay");
const appLayout = $("#app-layout");
const mainContent = $("#main-content");
const audioEl = $("#audio-el");
const playerBar = $("#player-bar");
const playerArt = $("#player-art");
const playerTitle = $("#player-title");
const playerArtist = $("#player-artist");
const playerPlayBtn = $("#player-play-btn");
const playerBookmarkBtn = $("#player-bookmark-btn");
const playerPrevBtn = $("#player-prev-btn");
const playerNextBtn = $("#player-next-btn");
const playerLyricsBtn = $("#player-lyrics-btn");
const playerExpandBtn = $("#player-expand-btn");
const playerCloseBtn = $("#player-close-btn");
const playerQueueBtn = $("#player-queue-btn");
const playerTrackInfo = $("#player-track-info");
const playerEq = $("#player-eq");
const playerProgressFill = $("#player-progress-fill");
const playerProgressBar = $("#player-progress-bar");
const fspOverlay = $("#fsp-overlay");
const fspBg = $("#fsp-bg");
const fspArt = $("#fsp-art");
const fspArtworkGlow = $("#fsp-artwork-glow");
const fspTitle = $("#fsp-title");
const fspArtist = $("#fsp-artist");
const fspBadge = $("#fsp-badge");
const fspPlayBtn = $("#fsp-play-btn");
const fspShuffleBtn = $("#fsp-shuffle-btn");
const fspRepeatBtn = $("#fsp-repeat-btn");
const fspPrevBtn = $("#fsp-prev-btn");
const fspNextBtn = $("#fsp-next-btn");
const fspProgressBar = $("#fsp-progress-bar");
const fspProgressFill = $("#fsp-progress-fill");
const fspProgressThumb = $("#fsp-progress-thumb");
const fspTime = $("#fsp-time");
const fspDuration = $("#fsp-duration");
const fspCloseBtn = $("#fsp-close-btn");
const fspLyrics = $("#fsp-lyrics");
const fspLyricsBody = $("#fsp-lyrics-body");
const fspLyricsHide = $("#fsp-lyrics-hide");
const fspLyricsToggle = $("#fsp-lyrics-toggle");
const fspKaraokeBtn = $("#fsp-karaoke-btn");
const karaokeOverlay = $("#karaoke-overlay");
const karaokeClose = $("#karaoke-close");
const karaokeArtist = $("#karaoke-artist");
const karaokeLine = $("#karaoke-line");
const karaokeNext = $("#karaoke-next");
const upnextPanel = $("#upnext-panel");
const upnextBody = $("#upnext-body");

$("#btn-min").addEventListener("click", () => window.aurisAPI.minimize());
$("#btn-max").addEventListener("click", () => window.aurisAPI.maximize());
$("#btn-close").addEventListener("click", () => window.aurisAPI.close());

document.addEventListener("keydown", (e) => {
  const k = e.key.toUpperCase();
  if (
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(k)) ||
    (e.ctrlKey && k === "U") ||
    (e.ctrlKey && k === "S") ||
    (e.ctrlKey && k === "R") ||
    e.key === "F5"
  )
    e.preventDefault();
});
document.addEventListener("contextmenu", (e) => e.preventDefault());

// =====================================================
// STATE
// =====================================================
const state = {
  currentDownloads: new Set(),
  queueItems: new Map(),
  isSearching: false,
  currentTab: "all",
  searchMode: "music",
  musicResults: null,
  lyricsResults: null,
  currentPage: "home",
  currentId: null,
  bookmarks: new Map(),
  follows: new Map(),
  playlists: [],
  currentPlaying: null,
  isCurrentPreview: false,
  playToken: 0,
  playbackQueue: [],
  playbackIndex: -1,
  profile: null,
  searchQuery: "",
  theme: "dark",
  accent: "green",
  fade: true,
  lyricsHidden: false,
};

let lyricsData = null,
  currentLyricIdx = -1,
  shuffleOn = false,
  repeatMode = 0;
const FADE_SEC = 2;

const ACCENTS = {
  green: { b: "#1db954", h: "#1ed760" },
  blue: { b: "#3b82f6", h: "#60a5fa" },
  purple: { b: "#8b5cf6", h: "#a78bfa" },
  pink: { b: "#ec4899", h: "#f472b6" },
  red: { b: "#ef4444", h: "#f87171" },
  orange: { b: "#f59e0b", h: "#fbbf24" },
  cyan: { b: "#06b6d4", h: "#22d3ee" },
};
function hexToSoft(hex) {
  const r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},.15)`;
}
function applyAccent(id) {
  const a = ACCENTS[id] || ACCENTS.green;
  const s = document.documentElement.style;
  s.setProperty("--accent", a.b);
  s.setProperty("--accent-hover", a.h);
  s.setProperty("--accent-soft", hexToSoft(a.b));
}

function toast(msg) {
  let c = $("#toast-container");
  if (!c) {
    c = document.createElement("div");
    c.id = "toast-container";
    c.className = "toast-container";
    document.body.appendChild(c);
  }
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// =====================================================
// MODALS
// =====================================================
function showPrompt(title, placeholder = "", initial = "", okLabel = "Create") {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `<div class="modal-box"><div class="modal-title">${escapeHtml(title)}</div><input class="modal-input" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(initial)}"/><div class="modal-btns"><button class="modal-btn cancel">Cancel</button><button class="modal-btn ok">${escapeHtml(okLabel)}</button></div></div>`;
    document.body.appendChild(overlay);
    const input = overlay.querySelector(".modal-input");
    setTimeout(() => {
      input.focus();
      input.select();
    }, 50);
    const close = (val) => {
      overlay.remove();
      resolve(val);
    };
    overlay
      .querySelector(".modal-btn.cancel")
      .addEventListener("click", () => close(null));
    overlay
      .querySelector(".modal-btn.ok")
      .addEventListener("click", () => close(input.value.trim() || null));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") close(input.value.trim() || null);
      if (e.key === "Escape") close(null);
    });
    overlay.addEventListener("mousedown", (e) => {
      if (e.target === overlay) close(null);
    });
  });
}

function showPlaylistPicker(tracks) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  const box = document.createElement("div");
  box.className = "modal-box wide";
  box.innerHTML = `<div class="modal-title">Add to playlist</div><div class="picker-list"></div><div class="picker-new"><input class="modal-input" placeholder="New playlist name..."/><button class="modal-btn ok">Create & add</button></div><div class="modal-btns"><button class="modal-btn cancel">Close</button></div>`;
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  const list = box.querySelector(".picker-list");
  const fill = () => {
    list.innerHTML = "";
    if (!state.playlists.length) {
      list.innerHTML =
        '<div class="picker-empty">No playlists yet — create one below.</div>';
      return;
    }
    state.playlists.forEach((pl) => {
      const row = document.createElement("div");
      row.className = "picker-row";
      row.innerHTML = `<span class="pl-ico">♪</span><span>${escapeHtml(pl.name)}</span><span class="picker-count">${pl.cnt || 0}</span>`;
      row.addEventListener("click", async () => {
        await window.aurisAPI.playlistAddMany({ pid: pl.id, tracks });
        toast(
          `Added ${tracks.length > 1 ? tracks.length + " songs" : '"' + tracks[0].title + '"'} to ${pl.name}`,
        );
        state.playlists = await window.aurisAPI.playlistList();
        renderSidebarPlaylists();
        overlay.remove();
      });
      list.appendChild(row);
    });
  };
  fill();
  box
    .querySelector(".picker-new .modal-btn")
    .addEventListener("click", async () => {
      const name = box.querySelector(".picker-new input").value.trim();
      if (!name) return;
      const id = await window.aurisAPI.playlistCreate(name);
      await window.aurisAPI.playlistAddMany({ pid: id, tracks });
      state.playlists = await window.aurisAPI.playlistList();
      renderSidebarPlaylists();
      toast("Created & added");
      overlay.remove();
    });
  box
    .querySelector(".modal-btn.cancel")
    .addEventListener("click", () => overlay.remove());
  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) overlay.remove();
  });
}

// =====================================================
// ROUTER
// =====================================================
const historyStack = [];
let historyIndex = -1;
function pushRoute(r) {
  const c = historyStack[historyIndex];
  if (c && c.type === r.type && c.page === r.page && c.id === r.id) return;
  historyStack.length = historyIndex + 1;
  historyStack.push(r);
  historyIndex++;
  updateNavButtons();
}
function navigate(r) {
  pushRoute(r);
  renderRoute(r);
}
function goBack() {
  if (historyIndex > 0) {
    historyIndex--;
    updateNavButtons();
    renderRoute(historyStack[historyIndex]);
  }
}
function goForward() {
  if (historyIndex < historyStack.length - 1) {
    historyIndex++;
    updateNavButtons();
    renderRoute(historyStack[historyIndex]);
  }
}
function updateNavButtons() {
  const b = $("#nav-back"),
    f = $("#nav-forward");
  if (b) b.disabled = historyIndex <= 0;
  if (f) f.disabled = historyIndex >= historyStack.length - 1;
}
function renderRoute(r) {
  if (r.type === "page") {
    state.currentId = null;
    setActiveSidebar(r.page);
    renderSidebarPlaylists();
    renderPage(r.page);
  } else if (r.type === "album") openAlbum(r.id);
  else if (r.type === "artist") openArtist(r.id);
  else if (r.type === "playlist") openPlaylist(r.id);
}
$("#nav-back").addEventListener("click", goBack);
$("#nav-forward").addEventListener("click", goForward);
document.addEventListener("mousedown", (e) => {
  if (e.button === 3) {
    e.preventDefault();
    goBack();
  } else if (e.button === 4) {
    e.preventDefault();
    goForward();
  }
});
document.addEventListener("mouseup", (e) => {
  if (e.button === 3 || e.button === 4) e.preventDefault();
});
document.addEventListener("auxclick", (e) => {
  if (e.button === 3 || e.button === 4) e.preventDefault();
});
document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key === "ArrowLeft") {
    e.preventDefault();
    goBack();
  }
  if (e.altKey && e.key === "ArrowRight") {
    e.preventDefault();
    goForward();
  }
  if (
    (e.ctrlKey && e.key.toLowerCase() === "k") ||
    (e.key === "/" && document.activeElement?.tagName !== "INPUT")
  ) {
    e.preventDefault();
    if (state.currentPage !== "search")
      navigate({ type: "page", page: "search" });
    setTimeout(() => {
      const si = $("#search-input");
      if (si) si.focus();
    }, 60);
  }
});
function setActiveSidebar(p) {
  $$(".sidebar-item").forEach((b) =>
    b.classList.toggle("active", b.dataset.page === p),
  );
}
$$(".sidebar-item").forEach((b) =>
  b.addEventListener("click", () =>
    navigate({ type: "page", page: b.dataset.page }),
  ),
);
$("#sidebar-user").addEventListener("click", () =>
  navigate({ type: "page", page: "profile" }),
);

window.aurisAPI.onMediaKey((k) => {
  if (k === "toggle") togglePlayPause();
  else if (k === "next") playNext(false);
  else if (k === "prev") playPrev();
});

// =====================================================
// THEME
// =====================================================
async function applyTheme(t) {
  state.theme = t;
  document.body.dataset.theme = t;
  const m = $("#theme-icon-moon"),
    s = $("#theme-icon-sun");
  if (m) m.style.display = t === "dark" ? "" : "none";
  if (s) s.style.display = t === "light" ? "" : "none";
}
$("#theme-quick-btn").addEventListener("click", async () => {
  const n = state.theme === "dark" ? "light" : "dark";
  await window.aurisAPI.setSettings({ theme: n });
  applyTheme(n);
});

// =====================================================
// BOOT
// =====================================================
async function init() {
  const [bookmarks, follows, profile, settings, playlists] = await Promise.all([
    window.aurisAPI.bookmarkList(),
    window.aurisAPI.followList(),
    window.aurisAPI.getProfile(),
    window.aurisAPI.getSettings(),
    window.aurisAPI.playlistList(),
  ]);
  state.bookmarks = new Map(bookmarks.map((x) => [x.id, x]));
  state.follows = new Map(follows.map((x) => [x.id, x]));
  state.playlists = playlists || [];
  state.fade = settings.fade !== false;
  applyTheme(settings.theme || "dark");
  applyAccent(settings.accent || "green");
  if (!profile) {
    setupOverlay.classList.remove("hidden");
    appLayout.hidden = true;
  } else {
    state.profile = profile;
    setupOverlay.classList.add("hidden");
    appLayout.hidden = false;
    applyProfile(profile);
    renderSidebarPlaylists();
    navigate({ type: "page", page: "home" });
  }
}
init();

function applyProfile(p) {
  const av = $("#sidebar-avatar"),
    nm = $("#sidebar-user-name"),
    sub = $("#sidebar-user-sub");
  if (av) {
    av.textContent = (p.name || "U").trim().charAt(0).toUpperCase();
    av.style.background = p.color || "#1db954";
  }
  if (nm) nm.textContent = p.name;
  const g = Array.isArray(p.genres) ? p.genres : p.genre ? [p.genre] : [];
  if (sub) sub.textContent = g.length ? g.join(" · ") : "Premium";
}

// =====================================================
// SETUP
// =====================================================
let setupStep = 1;
const setupData = { name: "", color: "#6366f1", genres: [] };
function setupNext() {
  if (setupStep === 2) {
    const n = $("#setup-name").value.trim();
    if (!n) {
      $("#setup-name").focus();
      return;
    }
    setupData.name = n;
    $("#setup-initials").textContent = n.charAt(0).toUpperCase();
  }
  if (setupStep < 4) {
    $$(`.setup-step[data-step="${setupStep}"]`).forEach((s) =>
      s.classList.remove("active"),
    );
    setupStep++;
    $$(`.setup-step[data-step="${setupStep}"]`).forEach((s) =>
      s.classList.add("active"),
    );
    if (setupStep === 2) setTimeout(() => $("#setup-name").focus(), 300);
  }
}
function setupPrev() {
  if (setupStep > 1) {
    $$(`.setup-step[data-step="${setupStep}"]`).forEach((s) =>
      s.classList.remove("active"),
    );
    setupStep--;
    $$(`.setup-step[data-step="${setupStep}"]`).forEach((s) =>
      s.classList.add("active"),
    );
  }
}
$$(".setup-colors .color-chip").forEach((c) =>
  c.addEventListener("click", () => {
    $$(".setup-colors .color-chip").forEach((x) =>
      x.classList.remove("active"),
    );
    c.classList.add("active");
    setupData.color = c.dataset.color;
    $("#setup-avatar-preview").style.background = c.dataset.color;
  }),
);
$$(".setup-genres .genre-chip").forEach((c) =>
  c.addEventListener("click", () => {
    const g = c.dataset.genre,
      i = setupData.genres.indexOf(g);
    if (i >= 0) {
      setupData.genres.splice(i, 1);
      c.classList.remove("active");
    } else {
      if (setupData.genres.length >= 3) {
        c.classList.add("shake");
        setTimeout(() => c.classList.remove("shake"), 300);
        return;
      }
      setupData.genres.push(g);
      c.classList.add("active");
    }
    $("#genre-count").textContent = `${setupData.genres.length}/3`;
    $$(".setup-genres .genre-chip").forEach((x) => {
      if (!x.classList.contains("active"))
        x.classList.toggle("disabled", setupData.genres.length >= 3);
    });
  }),
);
async function finishSetup() {
  const b = $("#setup-finish-btn");
  b.disabled = true;
  b.innerHTML = '<span class="spinner"></span> Setting up...';
  state.profile = {
    name: setupData.name,
    color: setupData.color,
    genres: setupData.genres,
    createdAt: Date.now(),
  };
  await window.aurisAPI.setProfile(state.profile);
  setTimeout(() => {
    setupOverlay.classList.add("hidden");
    appLayout.hidden = false;
    applyProfile(state.profile);
    renderSidebarPlaylists();
    navigate({ type: "page", page: "home" });
  }, 600);
}
$("#setup-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") setupNext();
});

// =====================================================
// SIDEBAR PLAYLISTS (drag & drop reorder)
// =====================================================
function renderSidebarPlaylists() {
  const list = $("#sidebar-pl-list");
  if (!list) return;
  list.innerHTML = "";
  state.playlists.forEach((pl) => {
    const item = document.createElement("div");
    item.className =
      "sidebar-pl-item" +
      (state.currentPage === "playlist" && state.currentId === pl.id
        ? " active"
        : "");
    item.draggable = true;
    item.innerHTML = `<span class="pl-ico">♪</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(pl.name)}</span>`;
    item.addEventListener("click", () =>
      navigate({ type: "playlist", id: pl.id }),
    );
    item.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (confirm(`Delete playlist "${pl.name}"?`)) {
        window.aurisAPI.playlistDelete(pl.id).then(() => {
          state.playlists = state.playlists.filter((x) => x.id !== pl.id);
          renderSidebarPlaylists();
          toast("Playlist deleted");
        });
      }
    });
    item.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/pl", pl.id);
      item.classList.add("dragging");
    });
    item.addEventListener("dragend", () => item.classList.remove("dragging"));
    item.addEventListener("dragover", (e) => {
      e.preventDefault();
      item.classList.add("drag-over");
    });
    item.addEventListener("dragleave", () =>
      item.classList.remove("drag-over"),
    );
    item.addEventListener("drop", (e) => {
      e.preventDefault();
      item.classList.remove("drag-over");
      const fromId = e.dataTransfer.getData("text/pl");
      if (!fromId || fromId === pl.id) return;
      const ids = state.playlists.map((p) => p.id);
      const from = ids.indexOf(fromId),
        to = ids.indexOf(pl.id);
      ids.splice(from, 1);
      ids.splice(to, 0, fromId);
      state.playlists = ids.map((id) =>
        state.playlists.find((p) => p.id === id),
      );
      window.aurisAPI.playlistReorder(ids);
      renderSidebarPlaylists();
    });
    list.appendChild(item);
  });
}
$("#pl-create-btn").addEventListener("click", async () => {
  const name = await showPrompt("New playlist", "Playlist name...");
  if (!name) return;
  const id = await window.aurisAPI.playlistCreate(name);
  state.playlists = await window.aurisAPI.playlistList();
  renderSidebarPlaylists();
  toast("Playlist created");
  navigate({ type: "playlist", id });
});

// =====================================================
// PAGES
// =====================================================
function renderPage(page) {
  mainContent.innerHTML = "";
  mainContent.scrollTop = 0;
  mainContent.classList.remove("page-enter");
  void mainContent.offsetWidth;
  mainContent.classList.add("page-enter");
  if (page === "home") renderHomePage();
  else if (page === "search") renderSearchPage();
  else if (page === "browse") renderBrowsePage();
  else if (page === "saved") renderSavedPage();
  else if (page === "following") renderFollowingPage();
  else if (page === "downloads") renderDownloadsPage();
  else if (page === "stats") renderStatsPage();
  else if (page === "profile") renderProfilePage();
  else if (page === "settings") renderSettingsPage();
}

function tintHeader(el, imgUrl) {
  const img = new Image();
  img.crossOrigin = "Anonymous";
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0, 40, 40);
    try {
      const d = x.getImageData(0, 0, 40, 40).data;
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let i = 0; i < d.length; i += 16) {
        const br = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (br > 30 && br < 230) {
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          n++;
        }
      }
      if (n) {
        r = (r / n) | 0;
        g = (g / n) | 0;
        b = (b / n) | 0;
      } else {
        r = 29;
        g = 185;
        b = 84;
      }
      el.style.background = `linear-gradient(180deg, rgba(${r},${g},${b},.30), transparent 75%)`;
    } catch (e) {}
  };
  img.src = imgUrl;
}

// ---------------- HOME ----------------
async function renderHomePage() {
  const h = new Date().getHours();
  const g =
    h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const head = document.createElement("div");
  head.innerHTML = `<h1 class="home-greeting">${g}, ${escapeHtml(state.profile?.name || "there")}</h1>`;
  mainContent.appendChild(head);
  const quick = document.createElement("div");
  quick.className = "home-quick-grid";
  const items = [
    {
      type: "saved",
      title: "Liked Songs",
      grad: "linear-gradient(135deg,#450af5,#c4efd9)",
      icon: `<svg width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    },
    {
      type: "downloads",
      title: "Downloads",
      grad: "linear-gradient(135deg,#1db954,#1ed760)",
      icon: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    },
  ];
  for (const a of [...state.follows.values()].slice(0, 4))
    items.push({ type: "artist", id: a.id, title: a.name, image: a.image });
  items.forEach((it, i) => {
    const card = document.createElement("div");
    card.className = "home-quick-card";
    card.style.animationDelay = `${i * 0.05}s`;
    card.innerHTML = `${it.image ? `<img src="${it.image}" class="home-quick-art"/>` : `<div class="home-quick-art icon-art" style="background:${it.grad}">${it.icon}</div>`}<div class="home-quick-title">${escapeHtml(it.title)}</div>`;
    card.addEventListener("click", () => {
      if (it.type === "saved") navigate({ type: "page", page: "saved" });
      else if (it.type === "downloads")
        navigate({ type: "page", page: "downloads" });
      else navigate({ type: "artist", id: it.id });
    });
    quick.appendChild(card);
  });
  mainContent.appendChild(quick);
  const recents = await window.aurisAPI.recentsList();
  if (recents.length)
    mainContent.appendChild(
      buildSection("Recently played", "recents", recents.slice(0, 8)),
    );
  const saved = await window.aurisAPI.bookmarkList();
  if (saved.length)
    mainContent.appendChild(
      buildSection("Your Liked Songs", "tracks", saved.slice(0, 8)),
    );
  const fol = [...state.follows.values()];
  if (fol.length)
    mainContent.appendChild(buildSection("Your Artists", "artists", fol));
  if (!saved.length && !fol.length && !recents.length) {
    const e = document.createElement("div");
    e.className = "empty-state";
    e.style.height = "280px";
    e.innerHTML = `<div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div><h3>Your library is empty</h3><p>Search or Browse to start building your collection</p>`;
    mainContent.appendChild(e);
  }
}

// ---------------- SEARCH ----------------
function renderSearchPage() {
  const container = document.createElement("div");
  container.innerHTML = `<div class="page-header"><div class="page-header-text"><h1>Search</h1><p>Find artists, albums, tracks, or lyrics</p></div></div>
  <div class="search-container"><div class="search-input-wrapper"><svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input type="text" id="search-input" placeholder="What do you want to listen to?" autocomplete="off" spellcheck="false" value="${escapeHtml(state.searchQuery)}"/><button id="search-btn" class="search-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button></div>
  <div class="search-mode-toggle"><button class="mode-btn ${state.searchMode === "music" ? "active" : ""}" data-mode="music">Music</button><button class="mode-btn ${state.searchMode === "lyrics" ? "active" : ""}" data-mode="lyrics">Lyrics</button></div><div class="recent-chips" id="recent-chips"></div></div>
  <div class="tabs-container" id="tabs-container" hidden><div class="tabs"><button class="tab-btn ${state.currentTab === "all" ? "active" : ""}" data-tab="all">All</button><button class="tab-btn" data-tab="tracks">Tracks <span class="tab-count" data-count="tracks">0</span></button><button class="tab-btn" data-tab="albums">Albums <span class="tab-count" data-count="albums">0</span></button><button class="tab-btn" data-tab="artists">Artists <span class="tab-count" data-count="artists">0</span></button><span class="tab-indicator"></span></div></div>
  <div id="results-container" class="results-container"></div>`;
  mainContent.appendChild(container);
  const searchInput = $("#search-input"),
    tabsContainer = $("#tabs-container"),
    resultsContainer = $("#results-container");
  setTimeout(() => searchInput.focus(), 80);
  window.aurisAPI.recentList().then((l) => renderChips(l));
  function renderChips(list) {
    const rc = $("#recent-chips");
    if (!rc) return;
    rc.innerHTML = "";
    (list || []).forEach((q) => {
      const c = document.createElement("button");
      c.className = "recent-chip";
      c.textContent = q;
      c.addEventListener("click", () => {
        searchInput.value = q;
        performSearch(q);
      });
      rc.appendChild(c);
    });
  }
  $("#search-btn").addEventListener("click", () => {
    const q = searchInput.value.trim();
    if (q) performSearch(q);
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) performSearch(q);
    }
  });
  $$(".mode-btn").forEach((b) =>
    b.addEventListener("click", () => {
      $$(".mode-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.searchMode = b.dataset.mode;
      searchInput.placeholder =
        state.searchMode === "lyrics"
          ? "Type lyrics you remember..."
          : "What do you want to listen to?";
      refreshSearchView();
    }),
  );
  tabsContainer.addEventListener("click", (e) => {
    const b = e.target.closest(".tab-btn");
    if (!b) return;
    $$(".tab-btn").forEach((x) => x.classList.toggle("active", x === b));
    state.currentTab = b.dataset.tab;
    moveIndicator(b);
    renderMusicResults();
  });
  function refreshSearchView() {
    const q = state.searchQuery;
    if (!q) {
      tabsContainer.hidden = true;
      resultsContainer.innerHTML = browseEmpty();
      return;
    }
    if (state.searchMode === "music") {
      if (state.musicResults) {
        tabsContainer.hidden = false;
        renderMusicResults();
      } else performSearch(q);
    } else {
      tabsContainer.hidden = true;
      if (state.lyricsResults) renderLyricsResults(state.lyricsResults);
      else performSearch(q);
    }
  }
  function browseEmpty() {
    return `<div class="empty-state"><div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div><h3>Browse all</h3><p>Search for your favorite artists, albums, or lyrics</p></div>`;
  }
  resultsContainer.innerHTML = browseEmpty();
  async function performSearch(q) {
    state.searchQuery = q;
    if (state.isSearching) return;
    state.isSearching = true;
    showSkeleton();
    window.aurisAPI.recentPush(q).then((l) => {
      if (state.currentPage === "search") renderChips(l);
    });
    try {
      if (state.searchMode === "music") {
        const data = await window.aurisAPI.search(q);
        state.musicResults = data;
        if (data.artists.length) {
          data.artists = data.artists.map((a) => {
            if (!a.image) {
              const al = data.albums.find((x) => x.artist === a.name);
              if (al) return { ...a, image: al.image };
              const tr = data.tracks.find((x) => x.artist === a.name);
              if (tr) return { ...a, image: tr.image };
            }
            return a;
          });
        }
        const has =
          data.artists.length + data.albums.length + data.tracks.length > 0;
        tabsContainer.hidden = !has;
        if (has) {
          updateTabCounts();
          renderMusicResults();
        } else resultsContainer.innerHTML = noResults("all");
      } else {
        const r = await window.aurisAPI.lyricsSearch(q);
        state.lyricsResults = r;
        tabsContainer.hidden = true;
        renderLyricsResults(r);
      }
    } catch (e) {
      resultsContainer.innerHTML = `<div class="error-state"><h3>Something went wrong</h3><p>${escapeHtml(e.message)}</p></div>`;
    } finally {
      state.isSearching = false;
    }
  }
  function showSkeleton() {
    const l = document.createElement("div");
    l.className = "skeleton-list";
    for (let i = 0; i < 6; i++) {
      const it = document.createElement("div");
      it.className = "skeleton-item";
      it.innerHTML = `<div class="skeleton-thumb"></div><div class="skeleton-info"><div class="skeleton-text"></div><div class="skeleton-text short"></div></div><div class="skeleton-duration"></div><div class="skeleton-btn"></div>`;
      l.appendChild(it);
    }
    resultsContainer.replaceChildren(l);
  }
  function noResults(k) {
    const l =
      {
        tracks: "tracks",
        albums: "albums",
        artists: "artists",
        all: "results",
      }[k] || "results";
    return `<div class="empty-state"><div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div><h3>No ${l} found</h3><p>Try a different search term</p></div>`;
  }
  function updateTabCounts() {
    const r = state.musicResults;
    if (!r) return;
    $$("[data-count]").forEach((el) => {
      el.textContent = r[el.dataset.count]?.length ?? 0;
    });
  }
  function moveIndicator(b) {
    const ind = tabsContainer.querySelector(".tab-indicator");
    if (!ind || !b) return;
    const t = tabsContainer.querySelector(".tabs").getBoundingClientRect();
    const r = b.getBoundingClientRect();
    ind.style.width = `${r.width}px`;
    ind.style.transform = `translateX(${r.left - t.left - 3}px)`;
  }
  function renderMusicResults() {
    const r = state.musicResults;
    if (!r) return;
    resultsContainer.innerHTML = "";
    const frag = document.createDocumentFragment();
    const tab = state.currentTab;
    if (tab === "all") {
      if (r.artists.length + r.albums.length + r.tracks.length === 0) {
        resultsContainer.innerHTML = noResults("all");
        return;
      }
      if (r.artists.length)
        frag.appendChild(buildSection("Artists", "artists", r.artists));
      if (r.albums.length)
        frag.appendChild(buildSection("Albums", "albums", r.albums));
      if (r.tracks.length)
        frag.appendChild(buildSection("Tracks", "tracks", r.tracks));
    } else if (tab === "tracks") {
      if (!r.tracks.length) {
        resultsContainer.innerHTML = noResults("tracks");
        return;
      }
      frag.appendChild(buildSection("Tracks", "tracks", r.tracks));
    } else if (tab === "albums") {
      if (!r.albums.length) {
        resultsContainer.innerHTML = noResults("albums");
        return;
      }
      frag.appendChild(buildSection("Albums", "albums", r.albums));
    } else if (tab === "artists") {
      if (!r.artists.length) {
        resultsContainer.innerHTML = noResults("artists");
        return;
      }
      frag.appendChild(buildSection("Artists", "artists", r.artists));
    }
    resultsContainer.appendChild(frag);
    observeImages(resultsContainer);
    const act = tabsContainer.querySelector(".tab-btn.active");
    if (act) moveIndicator(act);
  }
  function renderLyricsResults(results) {
    if (!results?.length) {
      resultsContainer.innerHTML = noResults("all");
      return;
    }
    const list = document.createElement("div");
    list.className = "track-list";
    list.addEventListener("click", (e) => {
      const item = e.target.closest("[data-id]");
      if (!item) return;
      const track = results.find((t) => t.id === item.dataset.id);
      if (!track) return;
      if (e.target.closest(".icon-btn.play-btn") || e.detail === 2) {
        setPlaybackQueue(
          results,
          results.findIndex((t) => t.id === track.id),
        );
        handlePlay(track);
      } else if (e.target.closest(".track-download-btn"))
        handleDownload(track, e.target.closest(".track-download-btn"));
      else if (e.target.closest(".icon-btn.pl-add-btn"))
        showPlaylistPicker([track]);
      else if (e.target.closest(".lyrics-genius-link")) {
        e.preventDefault();
        window.open(e.target.closest(".lyrics-genius-link").href, "_blank");
      }
    });
    results.forEach((track, i) => {
      const el = document.createElement("div");
      el.className = "lyrics-result-item";
      el.dataset.id = track.id;
      el.style.animationDelay = `${Math.min(i, 12) * 0.03}s`;
      el.innerHTML = `<img src="${track.image || fallbackImg()}" class="lyrics-art"/><div class="lyrics-info"><div class="lyrics-title">${escapeHtml(track.title)}</div><div class="lyrics-artist">${escapeHtml(track.artist)}</div>${track.album ? `<div class="lyrics-album">${escapeHtml(track.album)}</div>` : ""}${track.highlight ? `<div class="lyrics-highlight">"${track.highlight}..."</div>` : ""}<a href="${track.lyricsUrl}" class="lyrics-genius-link" target="_blank">View lyrics</a></div><div class="track-actions"><button class="icon-btn pl-add-btn" title="Add to playlist"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button><button class="icon-btn play-btn">${playIcon()}</button><button class="track-download-btn">${downloadIcon()}</button></div>`;
      list.appendChild(el);
    });
    resultsContainer.replaceChildren(list);
  }
  if (state.searchQuery) refreshSearchView();
}

// ---------------- BROWSE ----------------
const CHARTS = [
  { name: "Top Songs" },
  { name: "Pop", g: 14 },
  { name: "Hip-Hop", g: 18 },
  { name: "Rock", g: 21 },
  { name: "Dance", g: 17 },
  { name: "R&B", g: 15 },
  { name: "Alternative", g: 20 },
  { name: "Electronic", g: 8 },
  { name: "Country", g: 11 },
];
function ups(u) {
  return u
    ? u.replace("100x100bb", "1200x1200bb").replace("100x100", "1200x1200bb")
    : "";
}
async function renderBrowsePage() {
  mainContent.appendChild(header("Browse", "Charts & new releases"));
  const chips = document.createElement("div");
  chips.className = "browse-chips";
  CHARTS.forEach((ch, i) => {
    const b = document.createElement("button");
    b.className = "browse-chip" + (i === 0 ? " active" : "");
    b.textContent = ch.name;
    b.addEventListener("click", () => {
      $$(".browse-chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      loadChart(ch);
    });
    chips.appendChild(b);
  });
  mainContent.appendChild(chips);
  const listWrap = document.createElement("div");
  listWrap.id = "browse-results";
  mainContent.appendChild(listWrap);
  loadChart(CHARTS[0]);
  const fol = [...state.follows.values()].slice(0, 5);
  if (fol.length) {
    const albums = [];
    for (const a of fol) {
      try {
        const d = await window.aurisAPI.getArtist(a.id);
        if (d.albums?.length) {
          const latest = [...d.albums].sort(
            (x, y) => (y.year || 0) - (x.year || 0),
          )[0];
          if (latest.year && new Date().getFullYear() - latest.year <= 2)
            albums.push(latest);
        }
      } catch (e) {}
    }
    if (albums.length) {
      const nr = document.createElement("div");
      mainContent.appendChild(nr);
      nr.appendChild(buildSection("New from your artists", "albums", albums));
      observeImages(nr);
    }
  }
  async function loadChart(ch) {
    listWrap.innerHTML = "";
    const url = `https://itunes.apple.com/us/rss/topsongs/limit=50${ch.g ? `/genre=${ch.g}` : ""}/json`;
    try {
      const data = await window.aurisAPI.rss(url);
      const entries = data.feed?.entry || [];
      const tracks = entries.map((e) => ({
        id: String(e.id?.attributes?.["im:id"] || Math.random()),
        title: e["im:name"]?.label,
        artist: e["im:artist"]?.label,
        image: ups((e["im:image"] || []).slice(-1)[0]?.label),
        album: e["im:collection"]?.label || "",
        duration: "",
        source: "itunes",
      }));
      listWrap.appendChild(
        buildSection(ch.name + " — Chart", "tracks", tracks),
      );
      observeImages(listWrap);
    } catch (e) {
      listWrap.innerHTML = `<div class="error-state"><h3>Chart unavailable</h3><p>${escapeHtml(e.message)}</p></div>`;
    }
  }
}

// ---------------- SAVED / FOLLOWING / DOWNLOADS ----------------
async function renderSavedPage() {
  const tracks = await window.aurisAPI.bookmarkList();
  state.bookmarks = new Map(tracks.map((t) => [t.id, t]));
  mainContent.appendChild(
    header(
      "Liked Songs",
      `${tracks.length} song${tracks.length !== 1 ? "s" : ""}`,
    ),
  );
  if (!tracks.length) {
    return mainContent.appendChild(
      empty(
        `<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>`,
        "Songs you like will appear here",
        "Save songs by tapping the heart icon",
      ),
    );
  }
  mainContent.appendChild(
    buildSection(null, "tracks", tracks, { showNumbers: true }),
  );
}
function renderFollowingPage() {
  const a = [...state.follows.values()];
  mainContent.appendChild(
    header("Following", `${a.length} artist${a.length !== 1 ? "s" : ""}`),
  );
  if (!a.length) {
    return mainContent.appendChild(
      empty(
        `<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/>`,
        "Not following anyone yet",
        "Follow artists from their profile page",
      ),
    );
  }
  mainContent.appendChild(buildSection(null, "artists", a));
}
function renderDownloadsPage() {
  mainContent.appendChild(header("Downloads", "Active and recent downloads"));
  const w = document.createElement("div");
  if (!state.queueItems.size) {
    w.innerHTML = `<div class="empty-state"><div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></div><h3>No downloads yet</h3><p>Download tracks from search results to see them here</p></div>`;
  } else {
    const l = document.createElement("div");
    state.queueItems.forEach((i) => l.appendChild(i.cloneNode(true)));
    w.appendChild(l);
  }
  mainContent.appendChild(w);
}

// ---------------- STATS ----------------
async function renderStatsPage() {
  mainContent.appendChild(header("Your Stats", "Listening overview"));
  const s = await window.aurisAPI.getStats();
  const mins = Math.round(s.totals.ms / 60000);
  const grid = document.createElement("div");
  grid.className = "stat-grid";
  grid.innerHTML = `<div class="stat-card"><div class="stat-value">${s.totals.plays}</div><div class="stat-label">Total plays</div></div><div class="stat-card"><div class="stat-value">${mins}</div><div class="stat-label">Minutes listened</div></div><div class="stat-card"><div class="stat-value">${s.topArtists.length}</div><div class="stat-label">Artists explored</div></div>`;
  mainContent.appendChild(grid);
  if (s.topArtists.length)
    mainContent.appendChild(
      buildSection("Top artists", "statsArtists", s.topArtists),
    );
  if (s.topTracks.length)
    mainContent.appendChild(
      buildSection("Most played", "statsTracks", s.topTracks),
    );
  if (!s.totals.plays) {
    mainContent.appendChild(
      empty(
        `<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>`,
        "No listening data yet",
        "Play some music to build your stats",
      ),
    );
  }
}

// ---------------- PROFILE ----------------
async function renderProfilePage() {
  mainContent.appendChild(header("Your Profile", "Edit your identity"));
  const p = state.profile || {};
  const card = document.createElement("div");
  card.className = "profile-card";
  card.innerHTML = `<div class="profile-avatar-lg" id="profile-avatar-lg" style="background:${p.color || "#1db954"}">${escapeHtml((p.name || "U").charAt(0).toUpperCase())}</div><div><h3 style="font-size:20px;font-weight:800">${escapeHtml(p.name || "User")}</h3><p style="color:var(--text-muted);font-size:13px;margin-top:4px">Member since ${p.createdAt ? new Date(p.createdAt).getFullYear() : "now"}</p></div>`;
  mainContent.appendChild(card);

  const editGenres = Array.isArray(p.genres)
    ? [...p.genres]
    : p.genre
      ? [p.genre]
      : [];
  const fields = document.createElement("div");
  fields.className = "profile-fields";
  fields.innerHTML = `
    <div class="profile-field"><label>Display name</label><input class="profile-input" id="profile-name" value="${escapeHtml(p.name || "")}" maxlength="30"/></div>
    <div class="profile-field"><label>Avatar color</label><div class="color-chips" id="profile-colors">${["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#ef4444", "#06b6d4", "#8b5cf6", "#14b8a6"].map((c) => `<button class="color-chip ${(p.color || "#6366f1") === c ? "active" : ""}" data-color="${c}" style="background:${c}"></button>`).join("")}</div></div>
    <div class="profile-field"><label>Genres (up to 3)</label><div class="genre-chips" id="profile-genres">${["Pop", "Hip-Hop", "Rock", "Electronic", "R&B", "Jazz", "Classical", "Country", "Metal", "Latin", "Indie", "K-Pop"].map((g) => `<button class="genre-chip ${editGenres.includes(g) ? "active" : ""}" data-genre="${g}">${g}</button>`).join("")}</div></div>
    <div><button class="settings-btn" id="profile-save" style="background:var(--accent);color:#000;border-color:var(--accent)">Save changes</button></div>`;
  mainContent.appendChild(fields);

  let editColor = p.color || "#6366f1";
  fields.querySelectorAll("#profile-colors .color-chip").forEach((c) =>
    c.addEventListener("click", () => {
      fields
        .querySelectorAll("#profile-colors .color-chip")
        .forEach((x) => x.classList.remove("active"));
      c.classList.add("active");
      editColor = c.dataset.color;
      $("#profile-avatar-lg").style.background = editColor;
    }),
  );
  fields.querySelectorAll("#profile-genres .genre-chip").forEach((c) =>
    c.addEventListener("click", () => {
      const g = c.dataset.genre,
        i = editGenres.indexOf(g);
      if (i >= 0) {
        editGenres.splice(i, 1);
        c.classList.remove("active");
      } else {
        if (editGenres.length >= 3) {
          toast("Max 3 genres");
          return;
        }
        editGenres.push(g);
        c.classList.add("active");
      }
    }),
  );
  $("#profile-name").addEventListener("input", (e) => {
    const av = $("#profile-avatar-lg");
    av.textContent = (e.target.value || "U").charAt(0).toUpperCase();
  });
  $("#profile-save").addEventListener("click", async () => {
    const name = $("#profile-name").value.trim() || p.name || "User";
    state.profile = { ...p, name, color: editColor, genres: editGenres };
    await window.aurisAPI.setProfile(state.profile);
    applyProfile(state.profile);
    toast("Profile saved");
  });
}

// ---------------- SETTINGS ----------------
async function renderSettingsPage() {
  mainContent.appendChild(header("Settings", "Preferences & data"));

  const appearance = document.createElement("div");
  appearance.className = "settings-section";
  appearance.innerHTML = `<div class="settings-title">Appearance</div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Theme</div><div class="s">Dark or light interface</div></div><div class="theme-cards" style="gap:8px">
      <button class="theme-card ${state.theme === "dark" ? "active" : ""}" data-theme="dark" style="flex:0 0 90px;padding:10px"><div class="theme-preview" style="height:36px;background:#121212"><span class="sw" style="background:#1db954"></span></div><div class="theme-card-label" style="font-size:12px">Dark</div></button>
      <button class="theme-card ${state.theme === "light" ? "active" : ""}" data-theme="light" style="flex:0 0 90px;padding:10px"><div class="theme-preview" style="height:36px;background:#f7f7f7"><span class="sw" style="background:#1db954"></span></div><div class="theme-card-label" style="font-size:12px">Light</div></button>
    </div></div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Accent color</div><div class="s">Used for buttons, highlights & artwork glow</div></div><div class="accent-row">${Object.entries(
      ACCENTS,
    )
      .map(
        ([id, a]) =>
          `<button class="accent-chip ${state.accent === id ? "active" : ""}" data-accent="${id}" style="background:${a.b}"></button>`,
      )
      .join("")}</div></div>`;
  mainContent.appendChild(appearance);
  appearance.querySelectorAll(".theme-card").forEach((card) =>
    card.addEventListener("click", async () => {
      appearance
        .querySelectorAll(".theme-card")
        .forEach((x) => x.classList.remove("active"));
      card.classList.add("active");
      await window.aurisAPI.setSettings({ theme: card.dataset.theme });
      applyTheme(card.dataset.theme);
      toast("Theme: " + card.dataset.theme);
    }),
  );
  appearance.querySelectorAll(".accent-chip").forEach((chip) =>
    chip.addEventListener("click", async () => {
      appearance
        .querySelectorAll(".accent-chip")
        .forEach((x) => x.classList.remove("active"));
      chip.classList.add("active");
      state.accent = chip.dataset.accent;
      await window.aurisAPI.setSettings({ accent: chip.dataset.accent });
      applyAccent(chip.dataset.accent);
      toast("Accent updated");
    }),
  );

  const playback = document.createElement("div");
  playback.className = "settings-section";
  playback.innerHTML = `<div class="settings-title">Playback</div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Fade in / out</div><div class="s">Smooth volume fade at track start & end</div></div><div class="switch ${state.fade ? "on" : ""}" id="fade-switch"></div></div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Auto-play next</div><div class="s">Continue with the next track when a song ends</div></div><div class="switch on" style="cursor:default"></div></div>`;
  mainContent.appendChild(playback);
  $("#fade-switch").addEventListener("click", async function () {
    state.fade = !state.fade;
    this.classList.toggle("on", state.fade);
    await window.aurisAPI.setSettings({ fade: state.fade });
    toast(state.fade ? "Fade on" : "Fade off");
  });

  const storage = document.createElement("div");
  storage.className = "settings-section";
  const stats = await window.aurisAPI.cacheStats();
  const mb = (stats.size / 1024 / 1024).toFixed(1);
  storage.innerHTML = `<div class="settings-title">Storage</div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Stream cache</div><div class="s">${stats.count} files • ${mb} MB — cached songs play instantly & offline</div></div><button class="settings-btn" id="clear-cache-btn">Clear</button></div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Recently played</div><div class="s">Your listening history on Home</div></div><button class="settings-btn" id="clear-recents-btn">Clear</button></div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Liked songs</div><div class="s">Remove all liked tracks</div></div><button class="settings-btn danger" id="clear-liked-btn">Clear</button></div>
    <div class="settings-row"><div class="settings-row-info"><div class="t">Following</div><div class="s">Unfollow every artist</div></div><button class="settings-btn danger" id="clear-follows-btn">Clear</button></div>`;
  mainContent.appendChild(storage);
  $("#clear-cache-btn").addEventListener("click", async (e) => {
    await window.aurisAPI.clearCache();
    toast("Stream cache cleared");
    e.target.textContent = "Cleared ✓";
    setTimeout(() => (e.target.textContent = "Clear"), 1600);
  });
  $("#clear-recents-btn").addEventListener("click", async (e) => {
    await window.aurisAPI.recentsClear();
    toast("Recently played cleared");
    e.target.textContent = "Cleared ✓";
    setTimeout(() => (e.target.textContent = "Clear"), 1600);
  });
  $("#clear-liked-btn").addEventListener("click", async (e) => {
    await window.aurisAPI.bookmarkClear();
    state.bookmarks.clear();
    toast("Liked songs cleared");
    e.target.textContent = "Cleared ✓";
    if (state.currentPage === "saved") renderSavedPage();
  });
  $("#clear-follows-btn").addEventListener("click", async (e) => {
    await window.aurisAPI.followClear();
    state.follows.clear();
    toast("Following cleared");
    e.target.textContent = "Cleared ✓";
    if (state.currentPage === "following") renderFollowingPage();
  });

  const about = document.createElement("div");
  about.className = "settings-section";
  about.innerHTML = `<div class="settings-title">About</div><div class="settings-row"><div class="settings-row-info"><div class="t">Auris</div><div class="s">Version 1.0.0 — progressive streaming, playlists, lyrics & more. Built with Electron.</div></div></div>`;
  mainContent.appendChild(about);
}

function header(t, s) {
  const d = document.createElement("div");
  d.className = "page-header";
  d.innerHTML = `<div class="page-header-text"><h1>${escapeHtml(t)}</h1><p>${escapeHtml(s)}</p></div>`;
  return d;
}
function empty(p, t, s) {
  const d = document.createElement("div");
  d.className = "empty-state";
  d.innerHTML = `<div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${p}</svg></div><h3>${escapeHtml(t)}</h3><p>${escapeHtml(s)}</p>`;
  return d;
}

// =====================================================
// DETAIL PAGES
// =====================================================
function showPageSkeleton() {
  const s = document.createElement("div");
  s.className = "skeleton-list";
  for (let i = 0; i < 8; i++) {
    const it = document.createElement("div");
    it.className = "skeleton-item";
    it.innerHTML = `<div class="skeleton-thumb"></div><div class="skeleton-info"><div class="skeleton-text"></div><div class="skeleton-text short"></div></div><div class="skeleton-duration"></div><div class="skeleton-btn"></div>`;
    s.appendChild(it);
  }
  mainContent.appendChild(s);
}

async function openAlbum(id) {
  mainContent.innerHTML = "";
  mainContent.scrollTop = 0;
  showPageSkeleton();
  try {
    const album = await window.aurisAPI.getAlbum(id);
    mainContent.innerHTML = "";
    const head = document.createElement("div");
    head.className = "album-header";
    head.innerHTML = `<img src="${album.image}" class="album-art"/><div class="album-info"><div class="album-type">Album</div><h1 class="album-title">${escapeHtml(album.title)}</h1><div class="album-meta"><span class="album-artist">${escapeHtml(album.artist)}</span><span>•</span><span>${album.year}</span><span>•</span><span>${album.tracks.length} songs</span></div><div class="header-actions"><button id="download-all-btn" class="download-all-btn">${downloadIcon()} Download All</button><button id="add-all-pl-btn" class="artist-action-btn" style="background:transparent;color:var(--text-primary);border:1px solid var(--border-strong)">+ Add to playlist</button></div></div>`;
    mainContent.appendChild(head);
    tintHeader(head, album.image);
    mainContent.appendChild(
      buildSection(null, "tracks", album.tracks, {
        showNumbers: true,
        albumContext: true,
      }),
    );
    $("#download-all-btn").addEventListener("click", () =>
      handleAlbumDownload(album),
    );
    $("#add-all-pl-btn").addEventListener("click", () =>
      showPlaylistPicker(album.tracks),
    );
  } catch (e) {
    mainContent.innerHTML = `<div class="error-state"><h3>Error loading album</h3><p>${escapeHtml(e.message)}</p></div>`;
  }
}

async function openArtist(id) {
  mainContent.innerHTML = "";
  mainContent.scrollTop = 0;
  showPageSkeleton();
  try {
    const artist = await window.aurisAPI.getArtist(id);
    mainContent.innerHTML = "";
    const img =
      artist.image ||
      artist.albums?.[0]?.image ||
      artist.topSongs?.[0]?.image ||
      fallbackImg();
    const isF = state.follows.has(artist.id);
    const head = document.createElement("div");
    head.className = "artist-header";
    head.innerHTML = `<img src="${img}" class="artist-art"/><div class="artist-info"><div class="artist-type">Artist</div><h1 class="artist-title">${escapeHtml(artist.name)}</h1><div class="album-meta">${escapeHtml(artist.genre || "Artist")}${artist.topSongs?.length ? ` • ${artist.topSongs.length} tracks` : ""}${artist.albums?.length ? ` • ${artist.albums.length} albums` : ""}</div><div class="header-actions"><button class="follow-btn ${isF ? "following" : ""}" id="follow-btn">${isF ? "Following" : "Follow"}</button>${artist.topSongs?.length ? `<button class="artist-action-btn" id="download-all-songs-btn">${downloadIcon()} Download All</button>` : ""}</div></div>`;
    mainContent.appendChild(head);
    tintHeader(head, img);
    if (artist.topSongs?.length)
      mainContent.appendChild(
        buildSection("Popular", "tracks", artist.topSongs),
      );
    if (artist.albums?.length)
      mainContent.appendChild(
        buildSection("Discography", "albums", artist.albums),
      );
    const fb = $("#follow-btn");
    if (fb)
      fb.addEventListener("click", () =>
        toggleFollow({
          id: artist.id,
          name: artist.name,
          image: img,
          genre: artist.genre,
        }),
      );
    const db = $("#download-all-songs-btn");
    if (db)
      db.addEventListener("click", () =>
        handleDownloadAllTracks(artist.topSongs),
      );
  } catch (e) {
    mainContent.innerHTML = `<div class="error-state"><h3>Error loading artist</h3><p>${escapeHtml(e.message)}</p></div>`;
  }
}

async function openPlaylist(id) {
  mainContent.innerHTML = "";
  state.currentId = id;
  renderSidebarPlaylists();
  const pl = state.playlists.find((x) => x.id === id);
  const tracks = await window.aurisAPI.playlistTracks(id);
  const head = document.createElement("div");
  head.className = "album-header";
  head.innerHTML = `<div class="album-art" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent),var(--accent-hover));color:#000;font-size:56px">♪</div><div class="album-info"><div class="album-type">Playlist</div><h1 class="album-title">${escapeHtml(pl?.name || "Playlist")}</h1><div class="album-meta"><span>${tracks.length} songs</span><span>•</span><span style="color:var(--text-muted)">drag to reorder</span></div><div class="header-actions"><button class="artist-action-btn" id="pl-rename" style="background:transparent;color:var(--text-primary);border:1px solid var(--border-strong)">Rename</button><button class="artist-action-btn" id="pl-play-all" >${playIcon()} Play all</button></div></div>`;
  mainContent.appendChild(head);
  tintHeader(head, tracks[0]?.image || "");
  $("#pl-rename").addEventListener("click", async () => {
    const name = await showPrompt(
      "Rename playlist",
      "New name...",
      pl?.name || "",
      "Save",
    );
    if (!name) return;
    await window.aurisAPI.playlistRename({ id, name });
    state.playlists = await window.aurisAPI.playlistList();
    renderSidebarPlaylists();
    openPlaylist(id);
  });
  $("#pl-play-all").addEventListener("click", () => {
    if (tracks.length) {
      setPlaybackQueue(tracks, 0);
      handlePlay(tracks[0]);
    }
  });
  if (tracks.length)
    mainContent.appendChild(
      buildSection(null, "playlistTracks", tracks, { playlistId: id }),
    );
  else
    mainContent.appendChild(
      empty(
        `<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`,
        "Empty playlist",
        "Add songs using the + button on any track or album",
      ),
    );
}

// =====================================================
// SECTION BUILDER
// =====================================================
function observeImages(root) {
  root.querySelectorAll("img[data-src]").forEach((i) => imgObserver.observe(i));
}
const imgObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const img = en.target;
      const src = img.dataset.src;
      if (src) {
        img.src = src;
        img.onload = () => img.removeAttribute("data-loading");
        img.onerror = () => {
          img.src = fallbackImg();
          img.removeAttribute("data-loading");
        };
      }
      imgObserver.unobserve(img);
    });
  },
  { rootMargin: "300px" },
);
function fallbackImg() {
  return "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0iIzFhMWExYSIvPjxwYXRoIGQ9Ik05IDE4VjVsMTItMnYxMyIgc3Ryb2tlPSIjNmE2YTZhIiBzdHJva2Utd2lkdGg9IjEuNSIvPjxjaXJjbGUgY3g9IjYiIGN5PSIxOCIgcj0iMyIgc3Ryb2tlPSIjNmE2YTZhIiBzdHJva2Utd2lkdGg9IjEuNSIvPjxjaXJjbGUgY3g9IjE4IiBjeT0iMTYiIHI9IjMiIHN0cm9rZT0iIzZhNmE2YSIgc3Ryb2tlLXdpZHRoPSIxLjUiLz48L3N2Zz4=";
}

function buildSection(title, kind, items, options = {}) {
  const section = document.createElement("section");
  section.className = "section";
  if (title)
    section.innerHTML = `<div class="section-header"><div class="section-title">${escapeHtml(title)}</div></div>`;

  if (kind === "recents") {
    const grid = document.createElement("div");
    grid.className = "grid-row";
    items.forEach((t, i) => {
      const el = document.createElement("div");
      el.className = "card";
      el.style.animationDelay = `${i * 0.04}s`;
      el.innerHTML = `<div class="card-art-wrap"><img src="${t.image || fallbackImg()}" class="card-art"/><button class="card-play-btn">${playIcon()}</button></div><div class="card-title">${escapeHtml(t.title)}</div><div class="card-sub">${escapeHtml(t.artist)}</div>`;
      el.addEventListener("click", () => {
        setPlaybackQueue(
          items,
          items.findIndex((x) => x.id === t.id),
        );
        handlePlay(t);
      });
      grid.appendChild(el);
    });
    section.appendChild(grid);
  } else if (
    kind === "tracks" ||
    kind === "playlistTracks" ||
    kind === "statsTracks"
  ) {
    const list = document.createElement("div");
    list.className = "track-list";
    list.addEventListener("click", (e) => {
      const item = e.target.closest("[data-id]");
      if (!item) return;
      const track = items.find((t) => t.id === item.dataset.id);
      if (!track) return;
      if (
        e.target.closest(".track-play-overlay") ||
        e.target.closest(".icon-btn.play-btn") ||
        e.detail === 2
      ) {
        setPlaybackQueue(
          items,
          items.findIndex((t) => t.id === track.id),
        );
        handlePlay(track);
      } else if (e.target.closest(".icon-btn.bookmark-btn"))
        toggleBookmark(track);
      else if (e.target.closest(".track-download-btn"))
        handleDownload(track, e.target.closest(".track-download-btn"));
      else if (e.target.closest(".icon-btn.pl-add-btn"))
        showPlaylistPicker([track]);
    });
    // drag & drop reorder for playlist tracks
    if (kind === "playlistTracks") {
      items.forEach((t, i) => {
        // handlers attached after element creation below
      });
    }
    items.forEach((t, i) => {
      const bookmarked = state.bookmarks.has(t.id);
      const el = document.createElement("div");
      el.className = "track-item";
      el.dataset.id = t.id;
      el.style.animationDelay = `${Math.min(i, 12) * 0.03}s`;
      if (kind === "playlistTracks") el.draggable = true;
      el.innerHTML = `<div class="track-num-wrap">${options.showNumbers || kind === "playlistTracks" ? `<div class="track-num">${t.trackNumber || i + 1}</div>` : ""}<div class="track-play-overlay">${playIcon()}</div></div><img data-src="${t.image}" data-loading="true" class="track-thumb"/><div class="track-info"><div class="track-title">${escapeHtml(t.title)} ${t.explicit ? '<span class="explicit-badge">E</span>' : ""}</div><div class="track-artist">${escapeHtml(t.artist)} ${t.album && !options.albumContext ? `• ${escapeHtml(t.album)}` : ""}</div></div><div class="track-duration">${escapeHtml(t.duration || "")}</div><div class="track-actions">${kind === "playlistTracks" ? '<button class="icon-btn pl-remove-btn" title="Remove"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' : '<button class="icon-btn pl-add-btn" title="Add to playlist"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>'}<button class="icon-btn bookmark-btn ${bookmarked ? "bookmarked" : ""}">${bookmarkIcon(bookmarked)}</button><button class="track-download-btn">${downloadIcon()}</button></div>`;
      if (kind === "playlistTracks") {
        el.addEventListener("dragstart", (e) => {
          e.dataTransfer.setData("text/tr", t.id);
          el.classList.add("dragging");
        });
        el.addEventListener("dragend", () => el.classList.remove("dragging"));
        el.addEventListener("dragover", (e) => {
          e.preventDefault();
          el.classList.add("drag-over");
        });
        el.addEventListener("dragleave", () =>
          el.classList.remove("drag-over"),
        );
        el.addEventListener("drop", (e) => {
          e.preventDefault();
          el.classList.remove("drag-over");
          const fromId = e.dataTransfer.getData("text/tr");
          if (!fromId || fromId === t.id) return;
          const tids = items.map((x) => x.id);
          const from = tids.indexOf(fromId),
            to = tids.indexOf(t.id);
          tids.splice(from, 1);
          tids.splice(to, 0, fromId);
          window.aurisAPI
            .playlistReorderTracks({ pid: options.playlistId, tids })
            .then(() => openPlaylist(options.playlistId));
        });
        const rm = el.querySelector(".pl-remove-btn");
        if (rm)
          rm.addEventListener("click", () => {
            window.aurisAPI
              .playlistRemove({ pid: options.playlistId, tid: t.id })
              .then(() => {
                toast("Removed");
                openPlaylist(options.playlistId);
              });
          });
      }
      list.appendChild(el);
    });
    section.appendChild(list);
  } else if (kind === "albums") {
    const grid = document.createElement("div");
    grid.className = "grid-row";
    items.forEach((a, i) => {
      const el = document.createElement("div");
      el.className = "card album";
      el.style.animationDelay = `${Math.min(i, 12) * 0.04}s`;
      el.innerHTML = `<div class="card-art-wrap"><img data-src="${a.image}" data-loading="true" class="card-art"/><button class="card-play-btn">${playIcon()}</button><button class="card-add-btn" title="Add to playlist"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button></div><div class="card-title">${escapeHtml(a.title)}</div><div class="card-sub">${escapeHtml(a.artist)}${a.year ? ` • ${a.year}` : ""}</div>`;
      el.addEventListener("click", (e) => {
        if (e.target.closest(".card-add-btn")) {
          e.stopPropagation();
          window.aurisAPI
            .getAlbum(a.id)
            .then((al) => showPlaylistPicker(al.tracks))
            .catch(() => toast("Could not load album"));
          return;
        }
        if (e.target.closest(".card-play-btn")) {
          e.stopPropagation();
          window.aurisAPI
            .getAlbum(a.id)
            .then((al) => {
              if (al.tracks.length) {
                setPlaybackQueue(al.tracks, 0);
                handlePlay(al.tracks[0]);
              }
            })
            .catch(() => {});
          return;
        }
        navigate({ type: "album", id: a.id });
      });
      grid.appendChild(el);
    });
    section.appendChild(grid);
  } else if (kind === "artists" || kind === "statsArtists") {
    const grid = document.createElement("div");
    grid.className = "grid-row artists";
    items.forEach((a, i) => {
      const following = state.follows.has(a.id);
      const name = a.name || a.artist;
      const el = document.createElement("div");
      el.className = "card artist";
      el.style.animationDelay = `${Math.min(i, 12) * 0.04}s`;
      el.innerHTML = `<div class="card-art-wrap"><img data-src="${a.image || fallbackImg()}" data-loading="true" class="card-art"/></div><div class="card-title" style="text-align:center;">${escapeHtml(name)}</div><div class="card-sub" style="text-align:center;">${kind === "statsArtists" ? `${a.c} plays` : following ? "Following" : escapeHtml(a.genre || "Artist")}</div>`;
      if (kind === "artists")
        el.addEventListener("click", () =>
          navigate({ type: "artist", id: a.id }),
        );
      grid.appendChild(el);
    });
    section.appendChild(grid);
  }
  setTimeout(() => observeImages(section), 0);
  return section;
}

// =====================================================
// ICONS
// =====================================================
function bookmarkIcon(f) {
  return f
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
}
function playIcon() {
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
}
function miniPlayIcon() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
}
function miniPauseIcon() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
}
function fspPlayIcon() {
  return `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
}
function fspPauseIcon() {
  return `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
}
function downloadIcon() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
}

// =====================================================
// PLAYBACK
// =====================================================
function setPlaybackQueue(tracks, index) {
  state.playbackQueue = [...tracks];
  state.playbackIndex = index;
  renderUpNext();
}
function playNext(auto = false) {
  const len = state.playbackQueue.length;
  if (!len) return;
  if (shuffleOn) {
    let i = Math.floor(Math.random() * len);
    if (len > 1 && i === state.playbackIndex) i = (i + 1) % len;
    state.playbackIndex = i;
    renderUpNext();
    return handlePlay(state.playbackQueue[i]);
  }
  if (state.playbackIndex < len - 1) {
    state.playbackIndex++;
    renderUpNext();
    handlePlay(state.playbackQueue[state.playbackIndex]);
  } else if (repeatMode === 1) {
    state.playbackIndex = 0;
    renderUpNext();
    handlePlay(state.playbackQueue[0]);
  } else if (!auto) {
    state.playbackIndex = 0;
    renderUpNext();
    handlePlay(state.playbackQueue[0]);
  }
}
function playPrev() {
  const len = state.playbackQueue.length;
  if (!len) return;
  if (audioEl.currentTime > 3) {
    audioEl.currentTime = 0;
    return;
  }
  state.playbackIndex = (state.playbackIndex - 1 + len) % len;
  renderUpNext();
  handlePlay(state.playbackQueue[state.playbackIndex]);
}
function resetProgressInstant() {
  playerProgressFill.style.width = "0%";
  fspProgressFill.style.width = "0%";
  fspProgressThumb.style.left = "0%";
  fspTime.textContent = "0:00";
  fspDuration.textContent = "0:00";
}

async function handlePlay(track) {
  const token = ++state.playToken;
  resetProgressInstant();
  playerTitle.textContent = track.title;
  playerArtist.textContent = track.artist;
  playerArt.src = track.image || fallbackImg();
  playerPlayBtn.innerHTML = '<span class="spinner"></span>';
  playerEq.classList.remove("active");
  fspTitle.textContent = track.title;
  fspArtist.textContent = track.artist;
  fspArt.src = track.image || fallbackImg();
  fspPlayBtn.innerHTML =
    '<span class="spinner" style="width:24px;height:24px;border-width:3px;"></span>';
  fspBadge.hidden = true;
  playerBar.classList.add("visible");
  if (track.image) applyCoverColors(track.image);
  updatePlayerBookmarkBtn();
  loadLyrics(track);
  audioEl.volume = state.fade ? 0 : 1;
  try {
    const result = await window.aurisAPI.stream({
      title: track.title,
      artist: track.artist,
      durationMs: track.durationMs,
      previewUrl: track.previewUrl,
    });
    if (token !== state.playToken) return;
    if (!result.success) {
      playerTitle.textContent = "Failed: " + (result.error || "unknown");
      playerPlayBtn.innerHTML = miniPlayIcon();
      fspPlayBtn.innerHTML = fspPlayIcon();
      toast("Playback failed: " + (result.error || "unknown"));
      return;
    }
    state.currentPlaying = track;
    state.isCurrentPreview = !!result.isPreview;
    audioEl.src = result.url;
    audioEl.play().catch((e) => console.error("[play] error:", e.message));
    playerPlayBtn.innerHTML = miniPauseIcon();
    fspPlayBtn.innerHTML = fspPauseIcon();
    playerEq.classList.add("active");
    if (state.isCurrentPreview) {
      playerArtist.innerHTML = `${escapeHtml(track.artist)} <span class="preview-badge">Preview</span>`;
      fspBadge.hidden = false;
    } else {
      playerArtist.textContent = track.artist;
      fspBadge.hidden = true;
    }
    window.aurisAPI.recentsAdd(track);
    window.aurisAPI.logPlay(track);
    setTimeout(prefetchNext, 3000);
  } catch (err) {
    if (token !== state.playToken) return;
    playerPlayBtn.innerHTML = miniPlayIcon();
    toast("Error: " + err.message);
  }
}

function prefetchNext() {
  const len = state.playbackQueue.length;
  if (!len) return;
  const i = (state.playbackIndex + 1) % len;
  const n = state.playbackQueue[i];
  if (n && n.id !== state.currentPlaying?.id) {
    window.aurisAPI
      .stream({
        title: n.title,
        artist: n.artist,
        durationMs: n.durationMs,
        previewUrl: n.previewUrl,
      })
      .catch(() => {});
  }
}

function applyCoverColors(url) {
  const img = new Image();
  img.crossOrigin = "Anonymous";
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0, 40, 40);
    try {
      const d = x.getImageData(0, 0, 40, 40).data;
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let i = 0; i < d.length; i += 16) {
        const br = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (br > 30 && br < 230) {
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          n++;
        }
      }
      if (n) {
        r = (r / n) | 0;
        g = (g / n) | 0;
        b = (b / n) | 0;
      } else {
        r = 29;
        g = 185;
        b = 84;
      }
      fspBg.style.backgroundImage = `url(${url})`;
      fspArtworkGlow.style.background = `rgb(${r},${g},${b})`;
    } catch (e) {
      fspBg.style.backgroundImage = `url(${url})`;
    }
  };
  img.onerror = () => {
    fspBg.style.backgroundImage = `linear-gradient(135deg,var(--accent),var(--accent-hover))`;
  };
  img.src = url;
}

function togglePlayPause() {
  if (!audioEl.src) return;
  if (audioEl.paused) {
    audioEl.play();
    playerPlayBtn.innerHTML = miniPauseIcon();
    fspPlayBtn.innerHTML = fspPauseIcon();
    playerEq.classList.add("active");
  } else {
    audioEl.pause();
    playerPlayBtn.innerHTML = miniPlayIcon();
    fspPlayBtn.innerHTML = fspPlayIcon();
    playerEq.classList.remove("active");
  }
}

playerPlayBtn.addEventListener("click", togglePlayPause);
fspPlayBtn.addEventListener("click", togglePlayPause);
playerPrevBtn.addEventListener("click", playPrev);
playerNextBtn.addEventListener("click", () => playNext(false));
fspPrevBtn.addEventListener("click", playPrev);
fspNextBtn.addEventListener("click", () => playNext(false));
playerBookmarkBtn.addEventListener("click", () => {
  if (state.currentPlaying) toggleBookmark(state.currentPlaying);
});

function closePlayer() {
  state.playToken++;
  audioEl.pause();
  audioEl.removeAttribute("src");
  audioEl.load();
  state.currentPlaying = null;
  playerEq.classList.remove("active");
  playerBar.classList.remove("visible");
  hideFullscreen();
  karaokeOverlay.hidden = true;
}
playerCloseBtn.addEventListener("click", closePlayer);

function updatePlayerBookmarkBtn() {
  if (!state.currentPlaying) {
    playerBookmarkBtn.classList.remove("active");
    playerBookmarkBtn.innerHTML = bookmarkIcon(false);
    return;
  }
  const b = state.bookmarks.has(state.currentPlaying.id);
  playerBookmarkBtn.classList.toggle("active", b);
  playerBookmarkBtn.innerHTML = bookmarkIcon(b);
}

function updateShuffleRepeatUI() {
  playerShuffleBtn && playerShuffleBtn.classList.toggle("active", shuffleOn);
  fspShuffleBtn.classList.toggle("active", shuffleOn);
  fspRepeatBtn.classList.toggle("active", repeatMode > 0);
  $$(".repeat-one").forEach(
    (s) => (s.style.display = repeatMode === 2 ? "" : "none"),
  );
  $$(".repeat-normal").forEach(
    (s) => (s.style.display = repeatMode === 2 ? "none" : ""),
  );
}
function toggleShuffle() {
  shuffleOn = !shuffleOn;
  updateShuffleRepeatUI();
  toast(shuffleOn ? "Shuffle on" : "Shuffle off");
}
function cycleRepeat() {
  repeatMode = (repeatMode + 1) % 3;
  updateShuffleRepeatUI();
  toast(["Repeat off", "Repeat all", "Repeat one"][repeatMode]);
}
fspShuffleBtn.addEventListener("click", toggleShuffle);
fspRepeatBtn.addEventListener("click", cycleRepeat);

// ---------------- Up Next ----------------
playerQueueBtn.addEventListener("click", () => {
  upnextPanel.hidden = !upnextPanel.hidden;
  if (!upnextPanel.hidden) renderUpNext();
});
$("#upnext-close").addEventListener("click", () => (upnextPanel.hidden = true));
$("#upnext-clear").addEventListener("click", () => {
  state.playbackQueue = state.playbackQueue.slice(0, state.playbackIndex + 1);
  renderUpNext();
  toast("Queue cleared");
});
function renderUpNext() {
  if (upnextPanel.hidden) return;
  upnextBody.innerHTML = "";
  const now = state.playbackQueue[state.playbackIndex];
  if (now) {
    const n = document.createElement("div");
    n.className = "upnext-item now";
    n.innerHTML = `<img src="${now.image || fallbackImg()}"/><div class="un-info"><div class="un-t">${escapeHtml(now.title)}</div><div class="un-a">Now playing — ${escapeHtml(now.artist)}</div></div>`;
    upnextBody.appendChild(n);
  }
  state.playbackQueue.forEach((t, i) => {
    if (i <= state.playbackIndex) return;
    const item = document.createElement("div");
    item.className = "upnext-item";
    item.innerHTML = `<img src="${t.image || fallbackImg()}"/><div class="un-info"><div class="un-t">${escapeHtml(t.title)}</div><div class="un-a">${escapeHtml(t.artist)}</div></div><button class="upnext-remove">✕</button>`;
    item.querySelector(".upnext-remove").addEventListener("click", () => {
      state.playbackQueue.splice(i, 1);
      renderUpNext();
    });
    upnextBody.appendChild(item);
  });
}

// ---------------- Fullscreen + lyrics ----------------
function lyricsAvailable() {
  return !!(lyricsData?.synced?.length || lyricsData?.plain);
}
function openFullscreen() {
  if (!state.currentPlaying) return;
  fspTitle.textContent = state.currentPlaying.title;
  fspArtist.textContent = state.currentPlaying.artist;
  fspArt.src = state.currentPlaying.image || fallbackImg();
  fspBadge.hidden = !state.isCurrentPreview;
  if (state.currentPlaying.image) applyCoverColors(state.currentPlaying.image);
  fspPlayBtn.innerHTML = audioEl.paused ? fspPlayIcon() : fspPauseIcon();
  fspLyrics.hidden = !lyricsAvailable() || state.lyricsHidden;
  fspOverlay.classList.add("visible");
}
function hideFullscreen() {
  fspOverlay.classList.remove("visible");
}
playerExpandBtn.addEventListener("click", openFullscreen);
playerTrackInfo.addEventListener("click", openFullscreen);
fspCloseBtn.addEventListener("click", hideFullscreen);
fspLyricsHide.addEventListener("click", () => {
  state.lyricsHidden = true;
  fspLyrics.hidden = true;
});
fspLyricsToggle.addEventListener("click", () => {
  if (fspLyrics.hidden) {
    if (lyricsAvailable()) {
      state.lyricsHidden = false;
      fspLyrics.hidden = false;
    } else toast("No lyrics");
  } else {
    state.lyricsHidden = true;
    fspLyrics.hidden = true;
  }
});
playerLyricsBtn.addEventListener("click", async () => {
  if (!state.currentPlaying) return;
  if (!lyricsData) await loadLyrics(state.currentPlaying);
  if (lyricsAvailable()) {
    state.lyricsHidden = false;
    openFullscreen();
  } else toast("No lyrics found");
});
fspKaraokeBtn.addEventListener("click", () => {
  if (lyricsData?.synced?.length) {
    karaokeArtist.textContent = state.currentPlaying.artist;
    karaokeOverlay.hidden = false;
  } else toast("No synced lyrics for karaoke");
});
karaokeClose.addEventListener("click", () => (karaokeOverlay.hidden = true));

// ---------------- Lyrics ----------------
async function loadLyrics(track) {
  lyricsData = null;
  currentLyricIdx = -1;
  fspLyricsBody.innerHTML = "";
  const res = await window.aurisAPI.getLyrics({
    title: track.title,
    artist: track.artist,
  });
  if (state.currentPlaying?.id !== track.id) return;
  lyricsData = res;
  renderLyricsPanel();
}
function renderLyricsPanel() {
  if (!lyricsAvailable()) {
    fspLyrics.hidden = true;
    return;
  }
  fspLyricsBody.innerHTML = "";
  if (lyricsData.synced?.length) {
    lyricsData.synced.forEach((line) => {
      const el = document.createElement("div");
      el.className = "lyric-line";
      el.textContent = line.text || "♪";
      el.addEventListener("click", () => {
        audioEl.currentTime = line.time;
        if (audioEl.paused) audioEl.play();
      });
      fspLyricsBody.appendChild(el);
    });
  } else {
    lyricsData.plain.split("\n").forEach((text) => {
      const el = document.createElement("div");
      el.className = "lyric-line plain";
      el.textContent = text || "♪";
      fspLyricsBody.appendChild(el);
    });
  }
  currentLyricIdx = -1;
  if (fspOverlay.classList.contains("visible"))
    fspLyrics.hidden = state.lyricsHidden;
}
function updateLyricsSync() {
  if (!lyricsData?.synced) return;
  const t = audioEl.currentTime;
  const lines = lyricsData.synced;
  let idx = currentLyricIdx;
  while (idx + 1 < lines.length && lines[idx + 1].time <= t) idx++;
  while (idx >= 0 && lines[idx].time > t) idx--;
  if (idx !== currentLyricIdx) {
    currentLyricIdx = idx;
    const els = fspLyricsBody.children;
    for (let i = 0; i < els.length; i++)
      els[i].classList.toggle("active", i === idx);
    if (idx >= 0 && els[idx])
      els[idx].scrollIntoView({ behavior: "smooth", block: "center" });
    if (!karaokeOverlay.hidden) {
      karaokeLine.textContent = lines[idx]?.text || "♪";
      karaokeNext.textContent = lines[idx + 1]?.text || "";
    }
  }
}

// ---------------- rAF loop (progress + fade + lyrics) ----------------
let rafId = null,
  isDragging = false;
function startProgressLoop() {
  if (rafId) return;
  const loop = () => {
    rafId = requestAnimationFrame(loop);
    if (!audioEl.duration || isDragging) return;
    const pct = (audioEl.currentTime / audioEl.duration) * 100;
    playerProgressFill.style.width = pct + "%";
    fspProgressFill.style.width = pct + "%";
    fspProgressThumb.style.left = pct + "%";
    fspTime.textContent = formatTime(audioEl.currentTime);
    fspDuration.textContent = formatTime(audioEl.duration);
    if (state.fade) {
      const rem = audioEl.duration - audioEl.currentTime;
      if (rem < FADE_SEC && !audioEl.paused)
        audioEl.volume = Math.max(0, rem / FADE_SEC);
      else if (audioEl.volume < 1 && rem >= FADE_SEC)
        audioEl.volume = Math.min(1, audioEl.volume + 0.05);
    }
    updateLyricsSync();
  };
  loop();
}
startProgressLoop();

audioEl.addEventListener("ended", () => {
  playerPlayBtn.innerHTML = miniPlayIcon();
  fspPlayBtn.innerHTML = fspPlayIcon();
  playerEq.classList.remove("active");
  if (repeatMode === 2) {
    audioEl.currentTime = 0;
    audioEl.volume = state.fade ? 0 : 1;
    audioEl.play();
    return;
  }
  if (state.playbackQueue.length) playNext(true);
});
audioEl.addEventListener("play", () => playerEq.classList.add("active"));
audioEl.addEventListener("pause", () => playerEq.classList.remove("active"));
audioEl.addEventListener("error", () => {
  console.error("[audio] error:", audioEl.error);
  if (state.currentPlaying)
    toast("Playback error: " + (audioEl.error?.message || "unknown"));
});

function seekTo(e, bar) {
  if (!audioEl.duration) return;
  const r = bar.getBoundingClientRect();
  audioEl.currentTime =
    Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * audioEl.duration;
  audioEl.volume = state.fade ? audioEl.volume : 1;
}
playerProgressBar.addEventListener("mousedown", (e) => {
  isDragging = true;
  seekTo(e, playerProgressBar);
});
fspProgressBar.addEventListener("mousedown", (e) => {
  isDragging = true;
  seekTo(e, fspProgressBar);
});
document.addEventListener("mousemove", (e) => {
  if (isDragging)
    seekTo(
      e,
      fspOverlay.classList.contains("visible")
        ? fspProgressBar
        : playerProgressBar,
    );
});
document.addEventListener("mouseup", () => (isDragging = false));
function formatTime(s) {
  if (!s || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

// =====================================================
// BOOKMARKS / FOLLOWS
// =====================================================
async function toggleBookmark(track) {
  const id = track.id;
  const was = state.bookmarks.has(id);
  if (was) {
    await window.aurisAPI.bookmarkRemove(id);
    state.bookmarks.delete(id);
    toast("Removed from Liked Songs");
  } else {
    await window.aurisAPI.bookmarkAdd(track);
    state.bookmarks.set(id, track);
    toast("Added to Liked Songs");
  }
  $$(`[data-id="${CSS.escape(id)}"] .bookmark-btn`).forEach((b) => {
    const n = state.bookmarks.has(id);
    b.classList.toggle("bookmarked", n);
    b.innerHTML = bookmarkIcon(n);
  });
  updatePlayerBookmarkBtn();
  if (state.currentPage === "saved" && was) renderSavedPage();
  if (state.currentPage === "home") renderHomePage();
}
async function toggleFollow(artist) {
  const id = artist.id;
  const was = state.follows.has(id);
  if (was) {
    await window.aurisAPI.followRemove(id);
    state.follows.delete(id);
    toast(`Unfollowed ${artist.name}`);
  } else {
    await window.aurisAPI.followAdd(artist);
    state.follows.set(id, artist);
    toast(`Following ${artist.name}`);
  }
  const fb = $("#follow-btn");
  if (fb) {
    fb.classList.toggle("following", state.follows.has(id));
    fb.textContent = state.follows.has(id) ? "Following" : "Follow";
  }
  if (state.currentPage === "following") renderFollowingPage();
  if (state.currentPage === "home") renderHomePage();
}

// =====================================================
// DOWNLOADS
// =====================================================
async function handleAlbumDownload(album) {
  const b = $("#download-all-btn");
  b.disabled = true;
  b.innerHTML = '<span class="spinner"></span> Downloading...';
  const keys = album.tracks.map((t) => {
    const k = `${t.title}::${t.artist}`;
    addToQueue(t, k);
    return k;
  });
  try {
    const res = await window.aurisAPI.downloadAlbum({
      tracks: album.tracks,
      albumTitle: album.title,
      artist: album.artist,
    });
    if (res.cancelled) keys.forEach((k) => removeQueueItem(k));
  } catch (e) {
  } finally {
    b.disabled = false;
    b.innerHTML = `${downloadIcon()} Download All`;
  }
}
async function handleDownloadAllTracks(tracks) {
  const b = $("#download-all-songs-btn");
  b.disabled = true;
  b.innerHTML = '<span class="spinner"></span> Downloading...';
  tracks.forEach((t) => addToQueue(t, `${t.title}::${t.artist}`));
  try {
    for (const t of tracks)
      await window.aurisAPI.download({
        title: t.title,
        artist: t.artist,
        durationMs: t.durationMs,
      });
  } catch (e) {
  } finally {
    b.disabled = false;
    b.innerHTML = `${downloadIcon()} Download All`;
  }
}
async function handleDownload(track, btn) {
  const key = `${track.title}::${track.artist}`;
  if (state.currentDownloads.has(key)) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  state.currentDownloads.add(key);
  addToQueue(track, key);
  try {
    const res = await window.aurisAPI.download({
      title: track.title,
      artist: track.artist,
      durationMs: track.durationMs,
    });
    if (res.success) {
      updateQueueItem(key, 100, "completed");
      toast(`Downloaded: ${track.title}`);
    } else if (!res.cancelled)
      updateQueueItem(key, 0, "error", res.error || "Failed");
    else removeQueueItem(key);
  } catch (e) {
    updateQueueItem(key, 0, "error", e.message);
  } finally {
    state.currentDownloads.delete(key);
    btn.disabled = false;
    btn.innerHTML = downloadIcon();
  }
}
function addToQueue(track, key) {
  const el = document.createElement("div");
  el.className = "queue-item";
  el.id = `q-${CSS.escape(key)}`;
  el.innerHTML = `<div class="queue-item-header"><div class="queue-item-icon" style="background-image:url('${track.image || ""}')"></div><div class="queue-item-info"><div class="queue-item-title">${escapeHtml(track.title)}</div><div class="queue-item-artist">${escapeHtml(track.artist)}</div><div class="queue-status-slot"></div></div></div><div class="progress-bar"><div class="progress-fill" data-key="${CSS.escape(key)}"></div></div>`;
  state.queueItems.set(key, el);
}
function updateQueueItem(
  key,
  pct,
  status = "downloading",
  msg = "",
  retryCount = 0,
) {
  const fill = document.querySelector(
    `.progress-fill[data-key="${CSS.escape(key)}"]`,
  );
  const item = state.queueItems.get(key);
  if (fill) {
    fill.style.width = `${pct}%`;
    fill.classList.remove("completed", "retrying");
    if (status === "completed") fill.classList.add("completed");
    else if (retryCount > 0) fill.classList.add("retrying");
  }
  if (item) {
    const slot = item.querySelector(".queue-status-slot");
    if (status === "completed") {
      item.classList.add("completed");
      if (slot)
        slot.innerHTML = `<div class="queue-item-artist" style="color:var(--success)">Completed</div>`;
    } else if (status === "error") {
      if (slot)
        slot.innerHTML = `<div class="queue-item-artist" style="color:var(--error)">${escapeHtml(msg || "Failed")}</div>`;
    } else if (retryCount > 0) {
      if (slot)
        slot.innerHTML = `<div class="retry-badge">Retry ${retryCount}/5</div>`;
    } else if (slot) slot.innerHTML = "";
  }
}
function removeQueueItem(key) {
  const el = state.queueItems.get(key);
  if (!el) return;
  el.style.animation = "fadeOut 0.3s forwards";
  setTimeout(() => {
    el.remove();
    state.queueItems.delete(key);
  }, 300);
}
window.aurisAPI.onProgress((d) => {
  if (d.percent >= 100)
    updateQueueItem(d.id, 100, "completed", "", d.retry || 0);
  else updateQueueItem(d.id, d.percent, "downloading", "", d.retry || 0);
});

function escapeHtml(s) {
  if (!s) return "";
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
