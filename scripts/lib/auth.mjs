import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import { root } from "./utils.mjs";

const TOKEN_PATH = path.resolve(root, "drive_token.json");
const CREDS_PATH = path.resolve(root, "credentials.json");

export function getAuthClient() {
	if (!fs.existsSync(TOKEN_PATH)) throw new Error("Missing drive_token.json. Run: pnpm run drive:auth");
	if (!fs.existsSync(CREDS_PATH)) throw new Error("Missing credentials.json");
	const token = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
	const creds = JSON.parse(fs.readFileSync(CREDS_PATH, "utf8"));
	const { client_secret, client_id, redirect_uris } = creds.installed ?? creds.web ?? {};
	const oAuth2Client = new google.auth.OAuth2(
		client_id,
		client_secret,
		(redirect_uris && redirect_uris[0]) || "urn:ietf:wg:oauth:2.0:oob"
	);
	oAuth2Client.setCredentials(token);
	return oAuth2Client;
}


