<div align="center">

<img src="icon.svg" width="96" alt="Auris icon" />

# Auris 🎧

*your personal music universe*

A small, minimal desktop app for discovering, playing, and downloading music —
no account, no clutter, just you and the songs.

![Auris screenshot](screenshot.png)
<!-- ↑ drop a screenshot.png in the repo root and it will show up here -->

</div>

## ✨ What it does

- **Discover** — a home screen that greets you by name, with charts, new
  releases, and fresh drops from the artists you follow.
- **Search anything** — songs, artists, and albums. Forgot the title?
  Search by the lyrics you remember.
- **Play it your way** — queue with Up Next, shuffle, repeat one or all,
  crossfade, and a full-screen player for when the song deserves it.
- **Lyrics & karaoke** — synced lyrics that follow along line by line,
  with a karaoke mode for singing badly in private.
- **Your library** — liked songs, playlists you can rename and reorder,
  followed artists, and recently played, all stored locally.
- **Downloads** — save tracks or whole albums and keep an eye on them
  from the Downloads page.
- **Your stats** — top artists and most-played songs, quietly counted
  as you listen.
- **Make it yours** — pick your name, an accent color, and up to three
  favorite genres on first launch. Light or dark theme whenever.

## ⬇️ Download

Grab the latest build for Windows, macOS, or Linux from the
[Releases page](https://github.com/AmirmasoudAbedi/Auris/releases) —
installer, portable, `.dmg`, `.AppImage`, and `.deb` are all there.

## 🚀 Run it from source

You'll need [Node.js](https://nodejs.org) — and
[ffmpeg](https://ffmpeg.org) on your PATH is recommended for the best
download compatibility. `yt-dlp` is fetched automatically on first launch.

```bash
git clone https://github.com/AmirmasoudAbedi/Auris.git
cd Auris
npm install
npm start
```

### Build the app

```bash
npm run dist:win     # NSIS installer + portable .exe
npm run dist:mac     # .dmg + .zip (arm64 & Intel)
npm run dist:linux   # .AppImage + .deb
```

Builds land in `release/` via electron-builder. Releases are built
automatically by GitHub Actions — push a tag like `v1.0.0` and the
workflow in `.github/workflows/release.yml` builds every platform and
publishes the release. (It also generates `build/icon.png` from
`icon.svg`; for a local build, drop a 1024×1024 `build/icon.png` in
first.)

## 🛠 Under the hood

- **Electron** shell with a hand-written vanilla JS/CSS renderer — no framework
- **better-sqlite3** for your local library, playlists, and listening stats
- **iTunes Search API** for the catalog, artists, and albums
- **yt-dlp** for streaming and downloads
- **LRCLIB + Genius** for synced lyrics and search-by-lyrics

```
Auris/
├── main.js          # Electron main process, APIs, downloads, database
├── preload.js       # the bridge between the app and the UI
├── renderer/
│   ├── index.html   # the whole interface
│   ├── app.js       # player, pages, playlists, stats
│   └── style.css    # the cozy look
└── icon.svg
```

## 📝 A small note

Auris is a personal project, made for the love of music. Please respect
artists and only download content you have the right to keep.

## 📄 License

MIT © [Amirmasoud](https://github.com/AmirmasoudAbedi)

<div align="center">

made with ☕ and headphones on

</div>
