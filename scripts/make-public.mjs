import { readJson, writeJson, DATA_PATH } from "./lib/utils.mjs";
import { getAuthClient } from "./lib/auth.mjs";
import { getDrive, makeFilePublic } from "./lib/drive.mjs";

async function main() {
    const videos = readJson(DATA_PATH);
    if (!Array.isArray(videos)) throw new Error("data.json must be an array");
    const auth = getAuthClient();
    const drive = getDrive(auth);

	let updated = 0;
	let skipped = 0;
	for (const v of videos) {
		const fileId = v.driveFileId;
		if (!fileId) { skipped++; continue; }
		try {
            const links = await makeFilePublic(auth, fileId);
			if (v.webViewLink !== links.webViewLink || v.webContentLink !== links.webContentLink || v.directDownload !== links.directDownload) {
				v.webViewLink = links.webViewLink;
				v.webContentLink = links.webContentLink;
				v.directDownload = links.directDownload;
				updated++;
			}
			console.log(`Made public: ${fileId}`);
		} catch (e) {
			console.error(`Failed to update permissions for ${fileId}:`, e.message || e);
		}
	}
	writeJson(DATA_PATH, videos);
	console.log(`Done. Public links updated for ${updated} items. Skipped (no driveFileId): ${skipped}.`);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
