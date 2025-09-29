import fs from "node:fs";
import path from "node:path";
import { YtDlp } from "ytdlp-nodejs";
import { ensureDir, buildYoutubeUrl } from "./utils.mjs";

const root = process.cwd();
const DOWNLOAD_DIR = path.resolve(root, "downloads");
const YTDLP_BIN = path.resolve(root, "yt-dlp.exe");

export async function downloadVideoMp4ById(id, title) {
	const ytdlp = new YtDlp({ binaryPath: YTDLP_BIN });
	ensureDir(DOWNLOAD_DIR);
	const safeTitle = (title || id).replace(/[^a-zA-Z0-9_\-\s]+/g, "").slice(0, 80).trim() || id;
	const outBase = `${safeTitle}__${id}`;
	const output = path.join(DOWNLOAD_DIR, `${outBase}.mp4`);
	if (fs.existsSync(output)) return output;

	const urls = [buildYoutubeUrl(id), `https://www.youtube.com/shorts/${id}`];
	const formatFallback = "18/22/137+140/136+140/135+140/134+140/best[ext=mp4]/best";
	const attempts = [
		{ args: { output, format: formatFallback, "merge-output-format": "mp4", quiet: false, "force-ipv4": true, "extractor-args": "youtube:player_client=android" } },
		{ args: { output, format: formatFallback, "merge-output-format": "mp4", quiet: false, "force-ipv4": true, "extractor-args": "youtube:player_client=ios" } },
		{ args: { output, format: formatFallback, "merge-output-format": "mp4", quiet: false, "force-ipv4": true } }
	];

	let lastErr = null;
	for (const url of urls) {
		for (const attempt of attempts) {
			try {
				await ytdlp.execAsync(url, attempt.args);
				if (fs.existsSync(output)) return output;
			} catch (e) {
				lastErr = e;
			}
		}
	}
	throw new Error((lastErr && (lastErr.message || String(lastErr))) || ("Download failed: " + output));
}


