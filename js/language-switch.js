import * as TutuAnalytics from "./analytics.js?v=20261204";
export function initLanguageSwitch() {
	const select = document.getElementById("lang"),
		group = document.querySelector(".language-switch");
	const buttons = [...group.querySelectorAll("[data-language]")];
	function sync() {
		buttons.forEach((button) =>
			button.setAttribute(
				"aria-pressed",
				String(button.dataset.language === select.value),
			),
		);
		group.setAttribute(
			"aria-label",
			select.value === "tj" ? "Интихоби забон" : "Выбрать язык",
		);
	}
	buttons.forEach((button) =>
		button.addEventListener("click", () => {
			if (select.value !== button.dataset.language) {
				select.value = button.dataset.language;
				select.dispatchEvent(new Event("change", { bubbles: true }));
			}
			sync();
		}),
	);
	let previousLanguage = select.value;
	select.addEventListener("change", () => {
		TutuAnalytics.language(previousLanguage, select.value);
		previousLanguage = select.value;
		sync();
	});
	sync();
}
