type Video = {
	id: string;
	title: string;
	publishedAt: Date;
	duration: number;
	views: number;
	postedToTikTok?: boolean;
};

type SortState = { key: string | null; dir: "asc" | "desc" };

const tableEl = document.getElementById("data-table") as HTMLTableElement;
const wrapperEl = document.getElementById("table-wrapper") as HTMLDivElement;
const searchEl = document.getElementById("search") as HTMLInputElement;

let originalRows: Video[] = [];
let filteredRows: Video[] = [];
let headers: (keyof Video)[] = ["id", "title", "publishedAt", "duration", "views", "postedToTikTok"];
let sortState: SortState = { key: null, dir: "asc" };

function formatDate(d: Date): string {
	return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function renderHeader(): void {
	const thead = document.createElement("thead");
	const tr = document.createElement("tr");
	for (const key of headers) {
		const th = document.createElement("th");
		th.textContent = key;
		th.classList.add("sortable");
		th.addEventListener("click", () => {
			onHeaderClick(key);
		});
		const arrow = document.createElement("span");
		arrow.className = "arrow";
		arrow.textContent = sortState.key === key ? (sortState.dir === "asc" ? "▲" : "▼") : "↕";
		th.appendChild(arrow);
		if (sortState.key === key) th.classList.add("active");
		tr.appendChild(th);
	}
	const thActions = document.createElement("th");
	thActions.textContent = "actions";
	tr.appendChild(thActions);
	thead.appendChild(tr);
	tableEl.tHead?.remove();
	tableEl.appendChild(thead);
}

function renderBody(rows: Video[]): void {
	const tbody = document.createElement("tbody");
	for (const row of rows) {
		const tr = document.createElement("tr");
		for (const key of headers) {
			const td = document.createElement("td");
			const value = row[key];
			if (key === "id") {
				const a = document.createElement("a");
				a.href = `https://www.youtube.com/watch?v=${value}`;
				a.target = "_blank";
				a.rel = "noreferrer noopener";
				a.textContent = String(value);
				td.appendChild(a);
			} else if (key === "views" && typeof value === "number") {
				td.textContent = value.toLocaleString();
			} else if (key === "postedToTikTok") {
				const checkbox = document.createElement("input");
				checkbox.type = "checkbox";
				checkbox.checked = Boolean(value);
				checkbox.addEventListener("change", async (e) => {
					e.stopPropagation();
					const previous = Boolean(row.postedToTikTok);
					const desired = (e.currentTarget as HTMLInputElement).checked;
					checkbox.disabled = true;
					try {
						const res = await fetch(`/api/videos/${row.id}/tiktok`, {
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ postedToTikTok: desired })
						});
						if (!res.ok) throw new Error("Failed to update");
						row.postedToTikTok = desired;
					} catch (err) {
						console.error(err);
						checkbox.checked = previous;
					} finally {
						checkbox.disabled = false;
					}
				});
				td.appendChild(checkbox);
			} else if (key === "publishedAt" && value instanceof Date) {
				td.textContent = formatDate(value);
			} else {
				td.textContent = value == null ? "" : String(value);
			}
			tr.appendChild(td);
		}
		const tdActions = document.createElement("td");
		const del = document.createElement("button");
		del.textContent = "Delete";
		del.addEventListener("click", async (e) => {
			e.stopPropagation();
			del.disabled = true;
			try {
				const res = await fetch(`/api/videos/${row.id}`, { method: "DELETE" });
				if (!res.ok && res.status !== 204) throw new Error("Failed to delete");
				originalRows = originalRows.filter((v) => v.id !== row.id);
				filteredRows = filteredRows.filter((v) => v.id !== row.id);
				renderHeader();
				renderBody(filteredRows);
			} catch (err) {
				console.error(err);
			} finally {
				del.disabled = false;
			}
		});
		tdActions.appendChild(del);
		tr.appendChild(tdActions);
		tbody.appendChild(tr);
	}
	tableEl.tBodies[0]?.remove();
	tableEl.appendChild(tbody);
}

function onHeaderClick(key: keyof Video | "actions"): void {
	if (key === "actions") return;
	if (sortState.key === key) {
		sortState = { key, dir: sortState.dir === "asc" ? "desc" : "asc" };
	} else {
		sortState = { key, dir: "asc" };
	}
	sortRows();
	renderHeader();
	renderBody(filteredRows);
}

function sortRows(): void {
	if (!sortState.key) return;
	const { key, dir } = sortState as { key: keyof Video; dir: "asc" | "desc" };
	filteredRows.sort((a, b) => {
		const av = a[key];
		const bv = b[key];
		if (av == null && bv == null) return 0;
		if (av == null) return 1;
		if (bv == null) return -1;
		if (typeof av === "number" && typeof bv === "number") {
			return dir === "asc" ? av - bv : bv - av;
		}
		if (av instanceof Date && bv instanceof Date) {
			return dir === "asc" ? av.getTime() - bv.getTime() : bv.getTime() - av.getTime();
		}
		const as = String(av).toLowerCase();
		const bs = String(bv).toLowerCase();
		if (as < bs) return dir === "asc" ? -1 : 1;
		if (as > bs) return dir === "asc" ? 1 : -1;
		return 0;
	});
}

function attachSearch(): void {
	searchEl.addEventListener("input", () => {
		const q = searchEl.value.trim().toLowerCase();
		if (!q) {
			filteredRows = [...originalRows];
		} else {
			filteredRows = originalRows.filter((row) =>
				headers.some((h) => {
					const v = row[h];
					if (v instanceof Date) return formatDate(v).toLowerCase().includes(q) || v.toISOString().toLowerCase().includes(q);
					return String(v ?? "").toLowerCase().includes(q);
				})
			);
		}
		sortRows();
		renderHeader();
		renderBody(filteredRows);
	});
}

async function loadJson(): Promise<void> {
	const res = await fetch("/data.json", { cache: "no-store" });
	if (!res.ok) throw new Error(`Failed to load JSON: ${res.status}`);
	const raw = (await res.json()) as Array<Omit<Video, "publishedAt"> & { publishedAt: string }>;
	if (!Array.isArray(raw) || raw.length === 0) throw new Error("JSON has no rows");
	const data: Video[] = raw.map((r) => ({
		...r,
		publishedAt: new Date(r.publishedAt),
		postedToTikTok: typeof (r as any).postedToTikTok === "boolean" ? (r as any).postedToTikTok : false
	}));
	originalRows = data;
	filteredRows = [...originalRows];
}

function renderFooter(): void {
	const footer = document.createElement("div");
	footer.className = "footer";
	footer.innerHTML = `Rows: <span class="badge">${filteredRows.length.toLocaleString()}</span>`;
	wrapperEl.after(footer);
}

(async function init() {
	try {
		await loadJson();
		sortRows();
		renderHeader();
		renderBody(filteredRows);
		attachSearch();
		renderFooter();
	} catch (err) {
		console.error(err);
		wrapperEl.innerHTML = `<div style=\"padding:12px\">Failed to load table.</div>`;
	}
})();
