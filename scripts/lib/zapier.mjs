const ZAP_URL = process.env.ZAP_URL;
if (!ZAP_URL) {
	throw new Error("Missing ZAP_URL. Set it in your .env or environment before running.");
}

export async function postJson(url, payload) {
	const res = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload)
	});
	if (!res.ok) throw new Error(`Zapier POST failed: ${res.status}`);
	return await res.text();
}

export async function postToZapier(payload) {
	return postJson(ZAP_URL, payload);
}


