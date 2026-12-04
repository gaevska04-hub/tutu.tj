/* Cached Tutu calendar prices. No live supplier searches. */
export function initLivePrices({ getRubRate }) {
	// Enable only after the API owners approve production traffic.
	const enabled =
		document.querySelector('meta[name="tutu-live-prices-enabled"]')
			?.content === "true";
	const CACHE_KEY = "tutu-live-prices-v1";
	const BUDGET_KEY = "tutu-live-prices-budget-v1";
	const TTL = 20 * 60 * 1000;
	const DAILY_LIMIT = 40;
	const CALENDAR_URL = "https://calendar.tutu.ru/v2/min_price_calendar/";
	const allowedHost =
		location.hostname === "tutu.ru" ||
		location.hostname.endsWith(".tutu.ru");
	const dayFormatter = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Moscow",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	});
	function moscowDay(now = Date.now()) {
		const parts = Object.fromEntries(
			dayFormatter.formatToParts(now).map((p) => [p.type, p.value]),
		);
		return `${parts.year}-${parts.month}-${parts.day}`;
	}
	function addDays(day, n) {
		const d = new Date(day + "T12:00:00Z");
		d.setUTCDate(d.getUTCDate() + n);
		return d.toISOString().slice(0, 10);
	}
	function midnight(day) {
		return Date.parse(addDays(day, 1) + "T00:00:00+03:00");
	}
	function parseCalendarDate(value) {
		const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
		if (!m) return null;
		const iso = `${m[3]}-${m[2]}-${m[1]}`;
		const d = new Date(iso + "T00:00:00Z");
		return Number.isFinite(+d) && d.toISOString().slice(0, 10) === iso
			? iso
			: null;
	}
	function validPrice(p) {
		return (
			typeof p === "number" &&
			Number.isFinite(p) &&
			p >= 100 &&
			p <= 2000000
		);
	}
	function choosePrice(data, day = moscowDay()) {
		if (!data || typeof data !== "object" || Array.isArray(data))
			return null;
		const rows = Object.entries(data)
			.map(([date, value]) => ({
				date: parseCalendarDate(date),
				price: value?.price,
			}))
			.filter(
				(r) =>
					r.date &&
					validPrice(r.price) &&
					r.date >= day &&
					r.date < addDays(day, 30),
			);
		if (!rows.length) return null;
		const prices = rows.map((r) => r.price).sort((a, b) => a - b);
		const i = Math.floor(prices.length / 2);
		const median =
			prices.length % 2 ? prices[i] : (prices[i - 1] + prices[i]) / 2;
		return (
			rows
				.filter(
					(r) =>
						r.date >= addDays(day, 2) &&
						r.date <= addDays(day, 7) &&
						r.price >= median * 0.4 &&
						r.price <= median * 2.5,
				)
				.sort(
					(a, b) => a.price - b.price || a.date.localeCompare(b.date),
				)[0] || null
		);
	}
	function readJSON(key) {
		try {
			const value = localStorage.getItem(key);
			return value === null ? null : JSON.parse(value);
		} catch {
			return null;
		}
	}
	function writeJSON(key, value) {
		try {
			localStorage.setItem(key, JSON.stringify(value));
			return true;
		} catch {
			return false;
		}
	}
	const memory = new Map();
	function cacheKey(card) {
		return `calendar:${card.dataset.priceProduct}:${card.dataset.departureGeoId}:${card.dataset.arrivalGeoId}`;
	}
	function fresh(entry, now = Date.now()) {
		const day = moscowDay(now);
		return (
			entry &&
			entry.day === day &&
			Number.isFinite(entry.expiresAt) &&
			entry.expiresAt > now &&
			entry.expiresAt <= midnight(day) &&
			entry.expiresAt <= now + TTL &&
			(entry.value === null ||
				(validPrice(entry.value?.price) &&
					entry.value.date >= addDays(day, 2) &&
					entry.value.date <= addDays(day, 7)))
		);
	}
	function cached(key) {
		const saved = readJSON(CACHE_KEY);
		const disk =
			saved && typeof saved === "object" ? saved.entries?.[key] : null;
		const local = memory.get(key);
		const entry =
			fresh(disk) && (!fresh(local) || disk.expiresAt > local.expiresAt)
				? disk
				: local;
		return fresh(entry) ? entry : null;
	}
	async function saveCache(key, value) {
		const now = Date.now(),
			day = moscowDay(now);
		const entry = {
			day,
			expiresAt: Math.min(now + TTL, midnight(day)),
			value,
		};
		memory.set(key, entry);
		const save = () => {
			const previous = readJSON(CACHE_KEY);
			const entries =
				previous?.entries && typeof previous.entries === "object"
					? previous.entries
					: {};
			// Merge with other tabs and landings; prune only expired records.
			for (const [k, e] of Object.entries(entries))
				if (!fresh(e)) delete entries[k];
			entries[key] = entry;
			writeJSON(CACHE_KEY, {
				...(previous && typeof previous === "object" ? previous : {}),
				version: 1,
				entries,
			});
		};
		try {
			if (navigator.locks?.request)
				await navigator.locks.request(CACHE_KEY, save);
			else save();
		} catch {
			/* The in-memory cache still works. */
		}
	}
	const cards = [
		...document.querySelectorAll(".fare-card[data-price-product]"),
	];
	// Nine cards currently: 9 first requests + 5 refreshes = 14 per page visit.
	const VISIT_LIMIT = Math.ceil(cards.length * 1.5);
	let visitUsed = 0,
		active = 0,
		calendarStopped = false;
	const queue = [],
		pending = new Map(),
		visible = new Set(),
		results = new Map();
	function currentLanguage() {
		return document.getElementById("lang")?.value === "tj" ? "tj" : "ru";
	}
	function searchLink(card, date) {
		const from = card.dataset.departureGeoId,
			to = card.dataset.arrivalGeoId;
		const [y, m, d] = date.split("-"),
			params = new URLSearchParams();
		switch (card.dataset.priceProduct) {
			case "avia":
				params.set("class", "Y");
				params.set("passengers", "100");
				params.append("route[]", `${from}-${d}${m}${y}-${to}`);
				return "https://avia.tutu.ru/offers/?" + params;
			case "train":
				params.set("date", `${d}.${m}.${y}`);
				params.set("nnst1", from);
				params.set("nnst2", to);
				return "https://www.tutu.ru/poezda/rasp_d.php?" + params;
			case "bus": {
				const url = new URL(card.dataset.priceFallback);
				params.set("date", `${d}.${m}.${y}`);
				params.set("from", from);
				params.set("to", to);
				params.set("amount", "1");
				url.search = params.toString();
				return url.toString();
			}
			default:
				return card.dataset.priceFallback;
		}
	}
	function paint(card, result) {
		const el = card.querySelector(".price"),
			tj = currentLanguage() === "tj";
		if (!el) return;
		el.classList.remove("price-loading");
		el.removeAttribute("aria-busy");
		el.removeAttribute("aria-label");
		el.replaceChildren();
		if (result && validPrice(result.price)) {
			el.append(
				document.createTextNode(
					(tj ? "аз " : "от ") +
						new Intl.NumberFormat("ru-RU").format(
							Math.ceil(result.price),
						) +
						" ₽",
				),
			);
			// Keep the existing approximate TJS conversion, only for an actual calendar price.
			if (Number.isFinite(getRubRate()) && getRubRate() > 0) {
				const local = document.createElement("small");
				local.className = "price-local";
				local.dataset.dynamic = "";
				local.textContent =
					"≈ " +
					new Intl.NumberFormat("ru-RU").format(
						Math.round(result.price / getRubRate()),
					) +
					" TJS";
				el.append(local);
			}
			card.href = searchLink(card, result.date);
			el.title =
				(tj ? "Санаи сафар: " : "Дата поездки: ") +
				result.date.split("-").reverse().join(".");
		} else {
			el.textContent = tj ? "Нархро санҷед" : "Уточнить цену";
			el.removeAttribute("title");
			card.href = card.dataset.priceFallback;
		}
	}
	function loading(card) {
		const el = card.querySelector(".price");
		el.textContent = "";
		el.classList.add("price-loading");
		el.setAttribute("aria-busy", "true");
		el.setAttribute(
			"aria-label",
			currentLanguage() === "tj"
				? "Нарх бор шуда истодааст"
				: "Загружаем цену",
		);
		el.removeAttribute("title");
		card.href = card.dataset.priceFallback;
	}
	function render() {
		for (const card of cards) {
			if (!enabled || !allowedHost) {
				paint(card, null);
				continue;
			}
			const entry = cached(cacheKey(card));
			if (entry) {
				results.set(card, entry);
				paint(card, entry.value);
			} else if (results.has(card)) {
				results.delete(card);
				paint(card, null);
			}
		}
		const footer = document.getElementById("livePricesNote");
		if (footer)
			footer.textContent =
				currentLanguage() === "tj"
					? "Нархҳо ҳадди ақал аз рӯи маълумоти ҷустуҷӯи Туту мебошанд ва ҳангоми бронкунӣ метавонанд фарқ кунанд."
					: "Цены минимальные по данным поиска Туту и могут отличаться на момент бронирования.";
	}
	// Atomic across tabs. Without persistent storage or Web Locks, fail closed:
	// links/search remain usable, but requests cannot bypass the shared daily cap.
	async function reserve() {
		if (!navigator.locks?.request) return false;
		try {
			return await navigator.locks.request(BUDGET_KEY, () => {
				if (calendarStopped || visitUsed >= VISIT_LIMIT) return false;
				let budget;
				try {
					const raw = localStorage.getItem(BUDGET_KEY);
					budget = raw === null ? null : JSON.parse(raw);
				} catch {
					return false;
				}
				const day = moscowDay();
				if (
					budget &&
					(typeof budget.day !== "string" ||
						!Number.isInteger(budget.used) ||
						budget.used < 0)
				)
					return false;
				const used = budget?.day === day ? budget.used : 0;
				if (used >= DAILY_LIMIT) return false;
				if (!writeJSON(BUDGET_KEY, { day, used: used + 1 }))
					return false;
				visitUsed++;
				return true;
			});
		} catch {
			return false;
		}
	}
	async function requestCard(card, key) {
		// A card may have moved out of the viewport while waiting in the queue.
		if (!visible.has(card) || document.visibilityState === "hidden") return;
		const existing = cached(key);
		if (existing) {
			results.set(card, existing);
			paint(card, existing.value);
			return;
		}
		if (calendarStopped || !(await reserve())) {
			paint(card, null);
			return;
		}
		// A concurrent request can have tripped the service breaker during reservation.
		if (
			calendarStopped ||
			!visible.has(card) ||
			document.visibilityState === "hidden"
		) {
			paint(card, null);
			return;
		}
		const product = card.dataset.priceProduct;
		const params = new URLSearchParams({
			product,
			geo_mode: product,
			departure_geo_id: card.dataset.departureGeoId,
			arrival_geo_id: card.dataset.arrivalGeoId,
			client_type: "nonResidentLanding",
		});
		try {
			const response = await fetch(CALENDAR_URL + "?" + params, {
				credentials: "omit",
				...(typeof AbortSignal !== "undefined" && AbortSignal.timeout
					? { signal: AbortSignal.timeout(20000) }
					: {}),
			});
			if (response.status >= 500) {
				calendarStopped = true;
				paint(card, null);
				return;
			}
			if (!response.ok) {
				await saveCache(key, null);
				results.set(card, cached(key));
				paint(card, null);
				return;
			}
			const data = await response.json();
			const value = choosePrice(data);
			await saveCache(key, value);
			results.set(card, cached(key));
			paint(card, value);
		} catch {
			calendarStopped = true;
			paint(card, null);
		}
	}
	function pump() {
		while (active < 2 && queue.length) {
			const { card, key } = queue.shift();
			active++;
			requestCard(card, key).finally(() => {
				active--;
				pending.delete(key);
				// Duplicate route cards use the same result without another request.
				for (const other of visible) {
					if (cacheKey(other) !== key) continue;
					const entry = cached(key);
					if (entry) {
						results.set(other, entry);
						paint(other, entry.value);
					} else if (calendarStopped) paint(other, null);
				}
				pump();
			});
		}
	}
	function ensure(card) {
		const key = cacheKey(card),
			entry = cached(key);
		if (entry) {
			results.set(card, entry);
			paint(card, entry.value);
			return;
		}
		results.delete(card);
		if (
			!enabled ||
			!allowedHost ||
			calendarStopped ||
			visitUsed >= VISIT_LIMIT
		) {
			paint(card, null);
			return;
		}
		if (pending.has(key)) return;
		loading(card);
		pending.set(key, true);
		queue.push({ card, key });
		pump();
	}
	const api = { render };
	render();
	if (!enabled || !allowedHost) {
		cards.forEach((c) => paint(c, null));
		return api;
	}
	if (!("IntersectionObserver" in window)) {
		cards.forEach((c) => paint(c, null));
		return api;
	}
	const observer = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (
					e.isIntersecting &&
					e.intersectionRect.width > 0 &&
					e.intersectionRect.height > 0
				) {
					visible.add(e.target);
					ensure(e.target);
				} else {
					visible.delete(e.target);
					const el = e.target.querySelector(".price");
					if (
						el?.classList.contains("price-loading") &&
						!pending.has(cacheKey(e.target))
					)
						paint(e.target, null);
				}
			}
		},
		{ root: null, rootMargin: "0px", threshold: 0 },
	);
	cards.forEach((c) => observer.observe(c));
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState !== "hidden") {
			render();
			visible.forEach(ensure);
		}
	});
	document.getElementById("lang")?.addEventListener("change", render);
	window.addEventListener("storage", (e) => {
		if (e.key === CACHE_KEY) render();
	});
	window.addEventListener("pageshow", (e) => {
		if (e.persisted) {
			render();
			visible.forEach(ensure);
		}
	});
	return api;
}
