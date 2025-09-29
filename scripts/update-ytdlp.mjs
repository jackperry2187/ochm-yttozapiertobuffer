import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const OUT = path.resolve(root, "yt-dlp.exe");
const API = "https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest";

async function download(url, outPath) {
	const res = await fetch(url, { headers: { "User-Agent": "fromYoutubeToDrive-updater" } });
	if (!res.ok) throw new Error(`Failed to download: ${res.status}`);
	const buf = Buffer.from(await res.arrayBuffer());
	fs.writeFileSync(outPath, buf);
}

async function main() {
	console.log("Fetching latest yt-dlp release info...");
	const res = await fetch(API, { headers: { "User-Agent": "fromYoutubeToDrive-updater" } });
	if (!res.ok) throw new Error(`GitHub API failed: ${res.status}`);
	const rel = await res.json();
	const asset = (rel.assets || []).find(a => a.name === "yt-dlp.exe");
	if (!asset) throw new Error("yt-dlp.exe asset not found in latest release");
	console.log("Downloading:", asset.browser_download_url);
	await download(asset.browser_download_url, OUT);
	console.log("yt-dlp.exe updated at", OUT);
}

main().catch(e => { console.error(e); process.exit(1); });


