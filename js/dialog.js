/* Shared focus and background handling for the calendar dialogs. */

let active = null,
	trigger = null,
	background = [];
const controls = (overlay) =>
	[
		...overlay.querySelectorAll(
			'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]',
		),
	].filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
function focus(overlay) {
	const dialog = overlay.querySelector('[role="dialog"]');
	const selected = overlay.querySelector(".day.selected:not(:disabled)");
	(selected || controls(overlay)[0] || dialog).focus({ preventScroll: true });
}
function close(overlay) {
	if (active !== overlay) return;
	const previous = trigger;
	active = null;
	trigger = null;
	for (const [el, inert] of background) el.inert = inert;
	background = [];
	overlay.classList.remove("open");
	overlay.setAttribute("aria-hidden", "true");
	if (previous?.isConnected && !previous.disabled)
		previous.focus({ preventScroll: true });
}
function open(overlay, source) {
	if (active && active !== overlay) close(active);
	if (active !== overlay) {
		trigger = source || document.activeElement;
		active = overlay;
		background = [...document.body.children]
			.filter((el) => el !== overlay)
			.map((el) => [el, el.inert]);
		for (const [el] of background) el.inert = true;
	}
	overlay.classList.add("open");
	overlay.setAttribute("aria-hidden", "false");
	overlay.querySelector('[role="dialog"]').tabIndex = -1;
	focus(overlay);
}
document.addEventListener("keydown", (event) => {
	if (!active || event.key !== "Tab") return;
	const items = controls(active),
		first = items[0],
		last = items.at(-1);
	if (!items.length) {
		event.preventDefault();
		focus(active);
		return;
	}
	if (
		event.shiftKey &&
		(document.activeElement === first ||
			!items.includes(document.activeElement))
	) {
		event.preventDefault();
		last.focus();
	} else if (
		!event.shiftKey &&
		(document.activeElement === last ||
			!items.includes(document.activeElement))
	) {
		event.preventDefault();
		first.focus();
	}
});
document.addEventListener("focusin", (event) => {
	if (active && !active.contains(event.target)) focus(active);
});
export { open, close, focus };
