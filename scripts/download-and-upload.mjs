import fs from "node:fs";
import path from "node:path";
import { DATA_PATH, readJson } from "./lib/utils.mjs";
import { getAuthClient } from "./lib/auth.mjs";
import { uploadToDrive } from "./lib/drive.mjs";
import { downloadVideoMp4ById } from "./lib/yt.mjs";

const root = process.cwd();

async function main() {
	if (!fs.existsSync(DATA_PATH)) throw new Error("Missing data.json");
	const videos = readJson(DATA_PATH);
	if (!Array.isArray(videos)) throw new Error("data.json must be an array");
	const auth = getAuthClient();

    const parentFolderId = process.env.DRIVE_FOLDER_ID_SHORTS || null; // "Shorts" folder via env
    if (!parentFolderId) {
        throw new Error("Missing DRIVE_FOLDER_ID_SHORTS. Set it in your .env before running.");
    }

	for (const v of videos) {
		const { id, title } = v;
		if (!id) continue;
		try {
			const filePath = await downloadVideoMp4ById(id, title || id);
			const fileName = path.basename(filePath);
			const uploaded = await uploadToDrive(auth, filePath, fileName, parentFolderId);
			console.log(`Uploaded ${fileName} → Drive file ${uploaded.id}`);
		} catch (e) {
			console.error("Failed for id", id, e.message || e);
		}
	}
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
