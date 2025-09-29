import { readJson, writeJson, DATA_PATH, sanitizeTitle, buildDescription } from "./lib/utils.mjs";

function main() {
	const videos = readJson(DATA_PATH);
	if (!Array.isArray(videos)) throw new Error("data.json must be an array");
    for (const v of videos) {
        const normalizedTitle = sanitizeTitle(v.title);
        v.title = normalizedTitle;
        v.description = buildDescription(normalizedTitle);
    }
	writeJson(DATA_PATH, videos);
	console.log(`Updated ${videos.length} descriptions and normalized titles.`);
}

main();


