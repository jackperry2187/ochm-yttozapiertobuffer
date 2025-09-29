import fs from "node:fs";
import path from "node:path";
import { DATA_PATH, extractYoutubeId, sanitizeTitle, buildDescription, writeJson, readJson } from "./lib/utils.mjs";
import { getAuthClient } from "./lib/auth.mjs";
import { uploadToDrive, makeFilePublic } from "./lib/drive.mjs";
import { downloadVideoMp4ById } from "./lib/yt.mjs";
import { postToZapier } from "./lib/zapier.mjs";

// Merge or insert a record in data.json by video id
function upsertVideoRecord(videos, record) {
	const idx = videos.findIndex(v => v.id === record.id);
	if (idx >= 0) {
		videos[idx] = { ...videos[idx], ...record };
		return videos[idx];
	}
	videos.push(record);
	return record;
}

async function main() {
	const args = process.argv.slice(2);
	if (args.length < 2) {
		console.error("Usage: pnpm run process:one -- <youtube_id> <short_title> [drive_folder_id]");
		process.exit(1);
	}
	const rawId = String(args[0]).trim();
	const shortTitle = args[1];
	const parentFolderId = args[2] || process.env.DRIVE_FOLDER_ID_SHORTS || null;
	if (!parentFolderId) {
		console.error("Missing DRIVE_FOLDER_ID_SHORTS (or third arg). Set it in .env or pass as an argument.");
		process.exit(1);
	}

	// Accept ID directly; if a URL is passed, try to extract to be forgiving
	let id = null;
	if (/^[a-zA-Z0-9_-]{6,}$/.test(rawId)) id = rawId; else id = extractYoutubeId(rawId);
	if (!id) throw new Error("Please provide a valid YouTube video ID.");

	const normalizedTitle = sanitizeTitle(shortTitle);
	const description = buildDescription(normalizedTitle);
	const publishedAt = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

	// 1) Download
	const filePath = await downloadVideoMp4ById(id, normalizedTitle);
	const fileName = path.basename(filePath);

	// 2) Upload to Drive
	const auth = getAuthClient();
	const uploaded = await uploadToDrive(auth, filePath, fileName, parentFolderId);

	// 3) Make public + collect links
	const links = await makeFilePublic(auth, uploaded.id);

	// 4) Update data.json
	const videos = fs.existsSync(DATA_PATH) ? readJson(DATA_PATH) : [];
	if (!Array.isArray(videos)) throw new Error("data.json must be an array");
	const record = upsertVideoRecord(videos, {
		id,
		title: normalizedTitle,
		publishedAt,
		postedToTikTok: false,
		driveFileId: uploaded.id,
		webViewLink: links.webViewLink,
		webContentLink: links.webContentLink,
		directDownload: links.directDownload,
		description
	});
	writeJson(DATA_PATH, videos);

	// 5) Send to Zapier (for both YouTube and TikTok via Zap)
	const zapPayload = {
		title: record.title,
		description: record.description,
		downloadUrl: record.directDownload,
		postToTikTok: true
	};
	console.log("Posting to Zapier:", zapPayload.title);
	const zapRes = await postToZapier(zapPayload);
	console.log("Zapier response:", zapRes);

	console.log(`Done. Uploaded ${fileName} → Drive ${uploaded.id} and posted to Zap.`);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});


