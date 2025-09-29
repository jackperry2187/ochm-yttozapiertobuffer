import fs from "node:fs";
import path from "node:path";
import "dotenv/config";

// Project root and well-known paths
export const root = process.cwd();
export const DATA_PATH = path.resolve(root, "data.json");

// Generic helpers
export function readJson(filePath) {
	return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function writeJson(filePath, data) {
	fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function ensureDir(dir) {
	if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

// YouTube helpers
export function extractYoutubeId(input) {
	if (!input) return null;
	const idLike = String(input).trim();
	const urlMatch = idLike.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
	if (urlMatch) return urlMatch[1];
	const shortMatch = idLike.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
	if (shortMatch) return shortMatch[1];
	if (/^[a-zA-Z0-9_-]{6,}$/.test(idLike)) return idLike;
	return null;
}

export function buildYoutubeUrl(id) {
	return `https://www.youtube.com/watch?v=${id}`;
}

// Title/description helpers
const HASHTAGS = "#mtgtiktok #mtgcards #magicthegatheringcards #magicthegatheringfyp #mtgcommunity #mtgmodern #magicthegathering #magicthegatheringcommunity #cardgame #ccg #mtg #mtgdecks #mtgdeck #twitchclips #twitchtok #twitchmoments #streamclips";

export function sanitizeTitle(raw) {
	const title = (raw || "").replace(/\s*\|\s*ochivemind on\s*#Twitch\s*$/i, "").replace(/\s+#mtgmodern\s*$/i, "").replace(/\s+/g, " ").trim();
	return `${title} | ochivemind on #Twitch`;
}

export function buildDescription(title) {
	return `${title}\n${HASHTAGS}`;
}

// Drive link preference
export function bestDownloadLink(video) {
	return video.directDownload || video.webContentLink || video.webViewLink || null;
}


