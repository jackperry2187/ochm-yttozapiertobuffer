import { readJson, DATA_PATH, bestDownloadLink } from "./lib/utils.mjs";
import { postToZapier } from "./lib/zapier.mjs";

async function main() {
	const videos = readJson(DATA_PATH);
	if (!Array.isArray(videos)) throw new Error("data.json must be an array");
	const candidates = videos.filter(v => v.postedToTikTok === true && v.description && bestDownloadLink(v));
	if (candidates.length === 0) throw new Error("No eligible videos with postedToTikTok=false and public links.");
	const order = candidates.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());
    for (const chosen of order) {
        const payload = {
            title: chosen.title,
            description: chosen.description,
            downloadUrl: bestDownloadLink(chosen),
            postToTikTok: !chosen.postedToTikTok,
        };
        console.log("Posting to Zapier:", payload.title);
        const resText = await postToZapier(payload);
        console.log("Zapier response:", resText);
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});


