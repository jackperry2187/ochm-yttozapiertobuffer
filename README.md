# YouTube to TikTok/Instagram
## View the results on [https://www.tiktok.com/@ochivemind](https://www.tiktok.com/@ochivemind)

Automate your short-form content pipeline:
- Download a YouTube video (Short or standard video) locally
- Upload it to a Google Drive folder (and make it public)
- Maintain a local `data.json` catalog
- Trigger a Zapier workflow that queues posts to Buffer for TikTok and Instagram

This repo is modular and environment-driven so you can publish it safely and adapt it to your channel with minimal changes.

### Contents
- **Scripts overview**
- **Practical use cases**
- **Zapier + Buffer integration** (see `zapier_example.png`)
- **Adapting to your channel**
- **Setup**
- **Technologies**

---

## Scripts overview
All scripts live in `scripts/`.

### One-off flow
- **`process-one.mjs`**: End-to-end pipeline for a single video.
  - Input: YouTube video ID (or URL, but ID is preferred) and a short title.
  - Steps: download → upload to Drive → make public → upsert into `data.json` → POST to Zapier (which queues to Buffer).
  - Example:
    ```bash
    pnpm run process:one -- L_nSn14fgTU "Careful What You Wish For"
    ```

### Batch/maintenance flows
- **`download-and-upload.mjs`**: For every entry in `data.json`, downloads (if missing) and uploads to Drive.
- **`make-public.mjs`**: Ensures all `driveFileId` items in `data.json` are public; updates `webViewLink`, `webContentLink`, `directDownload`.
- **`sync-drive-ids.mjs`**: Finds and fills missing `driveFileId` values in `data.json` by searching Drive filenames for a suffix pattern of `__<id>.mp4`.
- **`add-descriptions.mjs`**: Normalizes titles and (re)builds descriptions consistently for all items in `data.json`.
- **`zapier-post.mjs`**: Iterates eligible entries in `data.json` and posts to your Zapier webhook (useful if you want to queue multiple items without re-uploading).
- **`update-ytdlp.mjs`**: Downloads the latest `yt-dlp.exe` to adapt to YouTube extractor changes.
- **`drive-auth.mjs`**: Interactive OAuth to generate/refresh `drive_token.json` using your Google OAuth `credentials.json`.

### Shared libraries
- **`scripts/lib/utils.mjs`**: JSON I/O, YouTube ID parsing, title/description helpers, best link selector, dotenv loading.
- **`scripts/lib/auth.mjs`**: Returns the Google OAuth2 client using local credentials and token.
- **`scripts/lib/drive.mjs`**: Google Drive client helpers (upload, make-public, fetch links).
- **`scripts/lib/yt.mjs`**: Robust `yt-dlp` wrapper for Shorts (tries multiple YouTube clients, IPv4, and common format fallbacks).
- **`scripts/lib/zapier.mjs`**: Simple JSON POST wrapper to your Zapier catch hook.

---

## Practical use cases

- **Publish a single new Short quickly**
  - Run `process-one.mjs` with the YouTube ID and a short title. It downloads, uploads, makes public, records metadata, and sends to Zapier/Buffer.

- **Backfill an existing catalog**
  - Prepare `data.json` with IDs and titles.
  - Run `drive:upload`, then `drive:makePublic`, then `drive:syncIds` to reconcile IDs and links.
  - Optionally run `zap:test` to queue posts via Zapier/Buffer.

- **Retitle or rewrite descriptions**
  - Update everything consistently using `update:descriptions`.

- **Keep downloads and extractor up-to-date**
  - Run `ytdlp:update` if downloads fail due to YouTube site changes.

---

## Zapier + Buffer integration

The project sends a JSON payload to your Zapier Catch Hook (`ZAP_URL`). The Zap uses Paths to split into channels:

> Note: Zapier “Webhooks by Zapier → Catch Hook” is a Professional-tier feature. You’ll need either a free 2‑week trial or a paid plan (at least ~$19.99/month) to use it.

- The screenshot `zapier_example.png` shows a flow of:
  1) Webhooks by Zapier – Catch Hook
  2) Paths – Split into paths
  3) TikTok path – Path condition checks a boolean field (e.g., `postToTikTok`) before continuing
  4) Buffer – Add to Queue (TikTok)
  5) Instagram path – Always runs
  6) Buffer – Add to Queue (Instagram)

Payload fields sent from this repo:
- **title**: Post title (already normalized)
- **description**: Full description including hashtags
- **downloadUrl**: Public Google Drive direct link (best effort)
- **postToTikTok**: Boolean you can use in Zapier to gate the TikTok path

Customize your Zap to map these fields to Buffer’s “Add to Queue” action for each channel and to add any hashtags, mentions, or default settings you need.

---

## Adapting to your channel

- **Environment variables**
  - Copy `.env.example` → `.env` and set:
    - `ZAP_URL` – your Zapier Catch Hook URL
    - `DRIVE_FOLDER_ID_SHORTS` – the target Google Drive folder ID for uploads

- **Google Cloud credentials**
  - Create a Google OAuth “Desktop app” client and save as `credentials.json` in the project root (ignored by git).
  - Authenticate once:
    ```bash
    pnpm run drive:auth
    ```

- **Drive Folder**
  - Create a folder for your shorts on Drive and put its ID into `DRIVE_FOLDER_ID_SHORTS`.

- **Data file**
  - Use `data.example.json` as a template to build your `data.json`.
  - Fields commonly used: `id`, `title`, `publishedAt`, `postedToTikTok`, `driveFileId`, `webViewLink`, `webContentLink`, `directDownload`, `description`.

- **yt-dlp**
  - If you hit errors like missing formats or nsig/SABR issues, run:
    ```bash
    pnpm run ytdlp:update
    ```

- **Zapier Paths**
  - Gate TikTok with the `postToTikTok` boolean from the payload (shown as a Path condition in `zapier_example.png`).
  - Instagram can “always run,” or add your own conditions.

---

## Setup

1) Install dependencies
```bash
pnpm install
```

2) Create environment and credentials
```bash
cp .env.example .env   # or create manually on Windows
# Fill ZAP_URL and DRIVE_FOLDER_ID_SHORTS in .env
# Place credentials.json in project root
```

3) Authenticate Google Drive
```bash
pnpm run drive:auth
```

4) Try processing one video
```bash
pnpm run process:one -- <VIDEO_ID> "<Short title>"
```

5) Optional maintenance commands
```bash
pnpm run drive:upload
pnpm run drive:makePublic
pnpm run drive:syncIds
pnpm run update:descriptions
pnpm run zap:test
```

### What’s ignored (safe to publish)
- `.env`, `credentials.json`, `drive_token.json`, `data.json`, and `downloads/` are in `.gitignore`.
- Use `data.example.json` for public examples.

### Security and privacy
- Do not commit or share `credentials.json`, `drive_token.json`, `.env`, or your `data.json`.
- Treat your Google Drive folder IDs and Zapier hook URL as sensitive. Sharing them may allow others to post on your behalf or access your media links.
- Rotate the Zapier hook URL and refresh Google tokens if you suspect exposure.

---

## Technologies
- **Node.js** runtime for all scripts
- **yt-dlp** (via `ytdlp-nodejs`) for robust YouTube downloads, including Shorts
- **Google Drive API** (`googleapis`) for uploads, permissions, and link fetching
- **Zapier Webhooks** for cross-platform posting automations
- **Buffer** as the scheduling layer in Zapier Paths
- **dotenv** for environment configuration
- (Repo includes a Vite/TS scaffold; the automation scripts are plain Node ESM modules)
