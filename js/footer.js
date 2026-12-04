export function initFooter() {
	const media = matchMedia("(max-width:650px)"),
		groups = [...document.querySelectorAll(".footer-group")];
	function layout() {
		groups.forEach((g) => (g.open = !media.matches));
	}
	layout();
	media.addEventListener("change", layout);
	groups.forEach((g) =>
		g.querySelector("summary").addEventListener("click", (e) => {
			if (!media.matches) e.preventDefault();
		}),
	);
}
