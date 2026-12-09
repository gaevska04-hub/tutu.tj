/* Shared landing goals for the common Tutu Yandex.Metrika counter. */

const counter = 7294060,
	landing = "tajikistan";
function send(goal, params, callback) {
	if (typeof window.ym !== "function") return false;
	try {
		window.ym(counter, "reachGoal", goal, { landing, ...params }, callback);
		return true;
	} catch {
		return false;
	}
}
function search(mode, url) {
	if (!url) {
		send("landing_search", { mode });
		return;
	}
	let complete = false;
	const navigate = () => {
		if (complete) return;
		complete = true;
		clearTimeout(timeout);
		window.location.assign(url);
	};
	// An unavailable/blocked counter must never prevent the search redirect.
	const timeout = setTimeout(navigate, 500);
	if (!send("landing_search", { mode }, navigate)) navigate();
}
function language(from, to) {
	const code = (value) => (value === "tj" ? "tg" : value);
	if (from !== to)
		send("landing_language", { from: code(from), to: code(to) });
}
function initAnalytics() {
	try {
		if (typeof window.ym === "function")
			window.ym(counter, "params", { landing });
	} catch {
		/* Analytics must not affect the landing controls. */
	}
}
export { initAnalytics, search, language };
