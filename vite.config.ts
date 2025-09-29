import { defineConfig } from "vite";
import type { Plugin } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

function videosApi(): Plugin {
	return {
		name: "videos-api",
		configureServer(server) {
			const jsonPath = resolve(process.cwd(), "data.json");

			function readData() {
				const txt = readFileSync(jsonPath, "utf8");
				return JSON.parse(txt) as Array<any>;
			}
			function writeData(data: Array<any>) {
				writeFileSync(jsonPath, JSON.stringify(data, null, 2) + "\n", "utf8");
			}

			server.middlewares.use(async (req, res, next) => {
				if (!req.url) return next();
				const url = new URL(req.url, "http://localhost");

				if (req.method === "PATCH" && url.pathname.startsWith("/api/videos/") && url.pathname.endsWith("/tiktok")) {
					const id = url.pathname.split("/")[3];
					let body = "";
					req.on("data", (chunk) => (body += chunk));
					req.on("end", () => {
						try {
							const payload = body ? JSON.parse(body) : {};
							const desired = !!payload.postedToTikTok;
							const data = readData();
							const idx = data.findIndex((v) => v.id === id);
							if (idx === -1) {
								res.statusCode = 404;
								res.end("Not found");
								return;
							}
							const current = data[idx];
							current.postedToTikTok = desired;
							data[idx] = current;
							writeData(data);
							res.setHeader("Content-Type", "application/json");
							res.end(JSON.stringify(current));
						} catch (e) {
							res.statusCode = 500;
							res.end("Error updating");
						}
					});
					return;
				}

				if (req.method === "DELETE" && url.pathname.startsWith("/api/videos/")) {
					const id = url.pathname.split("/")[3];
					try {
						const data = readData();
						const next = data.filter((v) => v.id !== id);
						if (next.length === data.length) {
							res.statusCode = 404;
							res.end("Not found");
							return;
						}
						writeData(next);
						res.statusCode = 204;
						res.end();
						return;
					} catch (e) {
						res.statusCode = 500;
						res.end("Error deleting");
						return;
					}
				}

				return next();
			});
		}
	};
}

export default defineConfig({
	plugins: [videosApi()]
});
