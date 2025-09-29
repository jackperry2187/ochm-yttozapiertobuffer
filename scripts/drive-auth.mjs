import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { google } from "googleapis";

const root = process.cwd();
const CREDENTIALS_PATH = path.resolve(root, "credentials.json");
const TOKEN_PATH = path.resolve(root, "drive_token.json");

const SCOPES = ["https://www.googleapis.com/auth/drive.file"]; // create/manage files created by the app

function loadCredentials() {
	if (!fs.existsSync(CREDENTIALS_PATH)) {
		console.error(`Missing credentials.json at ${CREDENTIALS_PATH}`);
		console.error("Download OAuth client credentials (Desktop app) from Google Cloud Console and save as credentials.json in the project root.");
		process.exit(1);
	}
	const content = fs.readFileSync(CREDENTIALS_PATH, "utf8");
	return JSON.parse(content);
}

function saveToken(token) {
	fs.writeFileSync(TOKEN_PATH, JSON.stringify(token, null, 2) + "\n", "utf8");
	console.log("Token stored to", TOKEN_PATH);
}

async function prompt(question) {
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
	return new Promise((resolve) => rl.question(question, (ans) => { rl.close(); resolve(ans); }));
}

async function main() {
	const creds = loadCredentials();
	const { client_secret, client_id, redirect_uris } = creds.installed ?? creds.web ?? {};
	if (!client_id || !client_secret) {
		console.error("Invalid credentials.json. Ensure you created an OAuth client of type 'Desktop app'.");
		process.exit(1);
	}
	const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, (redirect_uris && redirect_uris[0]) || "urn:ietf:wg:oauth:2.0:oob");

	if (fs.existsSync(TOKEN_PATH)) {
		console.log("Existing token found at", TOKEN_PATH);
		const token = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
		oAuth2Client.setCredentials(token);
		try {
			await oAuth2Client.getAccessToken();
			console.log("Token is valid.");
			return;
		} catch {
			console.log("Stored token invalid. Re-authenticating...");
		}
	}

	const authUrl = oAuth2Client.generateAuthUrl({
		access_type: "offline",
		scope: SCOPES,
		prompt: "consent"
	});
	console.log("Authorize this app by visiting this url:\n", authUrl);
	const code = await prompt("Enter the code from that page here: ");
	const { tokens } = await oAuth2Client.getToken(code.trim());
	oAuth2Client.setCredentials(tokens);
	saveToken(tokens);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
