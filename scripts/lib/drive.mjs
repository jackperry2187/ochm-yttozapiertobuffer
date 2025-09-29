import fs from "node:fs";
import mime from "mime-types";
import { google } from "googleapis";

export function getDrive(auth) {
	return google.drive({ version: "v3", auth });
}

export async function uploadToDrive(auth, filePath, name, parentFolderId) {
	const drive = getDrive(auth);
	const mimeType = mime.lookup(filePath) || "application/octet-stream";
	const fileMetadata = { name, ...(parentFolderId ? { parents: [parentFolderId] } : {}) };
	const media = { mimeType, body: fs.createReadStream(filePath) };
	const res = await drive.files.create({ requestBody: fileMetadata, media, fields: "id, name" });
	return res.data;
}

export async function makeFilePublic(auth, fileId) {
	const drive = getDrive(auth);
	try {
		await drive.permissions.create({ fileId, requestBody: { role: "reader", type: "anyone" } });
	} catch (err) {
		const status = err?.response?.status;
		if (!(status && (status === 403 || status === 400 || status === 409))) throw err;
	}
	const res = await drive.files.get({ fileId, fields: "id, webViewLink, webContentLink" });
	const { webViewLink, webContentLink } = res.data;
	const directDownload = `https://drive.google.com/uc?id=${fileId}`;
	return { webViewLink: webViewLink || null, webContentLink: webContentLink || null, directDownload };
}


