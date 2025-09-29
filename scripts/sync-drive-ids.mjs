import fs from "node:fs";
import { readJson, writeJson, DATA_PATH } from "./lib/utils.mjs";
import { getAuthClient } from "./lib/auth.mjs";
import { getDrive } from "./lib/drive.mjs";

async function findDriveFileIdByExactName(drive, name, parentFolderId) {
	// Use q with exact match on name and optional parent folder
	const parentFilter = parentFolderId ? ` and '${parentFolderId}' in parents` : "";
	const q = `name = '${name.replace(/'/g, "\\'")}' and trashed = false${parentFilter}`;
	const res = await drive.files.list({ q, fields: "files(id,name,parents)" });
	const files = res.data.files || [];
	return files.length > 0 ? files[0].id : null;
}

async function main() {
	if (!fs.existsSync(DATA_PATH)) throw new Error("Missing data.json");
	const videos = readJson(DATA_PATH);
	if (!Array.isArray(videos)) throw new Error("data.json must be an array");
    const auth = getAuthClient();
    const drive = getDrive(auth);
    const parentFolderId = process.env.DRIVE_FOLDER_ID_SHORTS || process.env.DRIVE_FOLDER_ID || null;

	let updated = 0;
	let missing = 0;
	for (const v of videos) {
		const id = v.id;
		if (!id) continue;
		// Our upload script names: "<sanitized title>__<id>.mp4". We cannot reconstruct the sanitized title easily, so
		// search by suffix '__<id>.mp4' via query on name contains isn't exact with suffix; Drive query supports name contains only.
		// Prefer exact by iterating possible matches: list by contains id and endswith .mp4, then pick the one ending with `__<id>.mp4`.
		const containsQ = `name contains '${id}' and name contains '.mp4' and trashed = false${parentFolderId ? ` and '${parentFolderId}' in parents` : ""}`;
		const res = await drive.files.list({ q: containsQ, fields: "files(id,name)" });
		const candidates = (res.data.files || []).filter(f => f.name.endsWith(`__${id}.mp4`));
		let fileId = null;
		if (candidates.length === 1) fileId = candidates[0].id;
		else if (candidates.length > 1) fileId = candidates[0].id; // pick first deterministically
		else {
			// As a fallback, try exact name if title sanitization removed special chars; user might have changed pattern
			const exactName = `${id}.mp4`;
			fileId = await findDriveFileIdByExactName(drive, exactName, parentFolderId);
		}
		if (fileId) {
			if (v.driveFileId !== fileId) {
				v.driveFileId = fileId;
				updated++;
			}
		} else {
			missing++;
		}
	}
	writeJson(DATA_PATH, videos);
	console.log(`Synced Drive IDs. Updated: ${updated}, Missing: ${missing}`);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
