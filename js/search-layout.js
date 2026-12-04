// Keep the search area stable while switching between the four products.
export function initSearchLayout() {
	const form = document.querySelector("#search"),
		hotel = document.querySelector("#hotelSearchGrid"),
		returnField = document.querySelector("#returnField"),
		note = document.querySelector("#oneWayNote");
	function alignSearchHeight() {
		const state = {
			hotel: form.classList.contains("hotel-mode"),
			oneWay: form.classList.contains("one-way"),
			hotelHidden: hotel.hidden,
			returnHidden: returnField.hidden,
			noteHidden: note.hidden,
		};
		form.style.minHeight = "0px";
		const heights = [];
		form.classList.remove("hotel-mode", "one-way");
		hotel.hidden = true;
		returnField.hidden = false;
		note.hidden = true;
		heights.push(form.getBoundingClientRect().height);
		form.classList.add("one-way");
		returnField.hidden = true;
		note.hidden = false;
		heights.push(form.getBoundingClientRect().height);
		form.classList.add("hotel-mode");
		hotel.hidden = false;
		note.hidden = true;
		heights.push(form.getBoundingClientRect().height);
		form.classList.toggle("hotel-mode", state.hotel);
		form.classList.toggle("one-way", state.oneWay);
		hotel.hidden = state.hotelHidden;
		returnField.hidden = state.returnHidden;
		note.hidden = state.noteHidden;
		form.style.minHeight = Math.ceil(Math.max(...heights)) + "px";
	}
	document
		.querySelectorAll(".tab")
		.forEach((tab) => tab.addEventListener("click", alignSearchHeight));
	document
		.querySelector("#lang")
		.addEventListener("change", () =>
			requestAnimationFrame(alignSearchHeight),
		);
	let width = innerWidth;
	window.addEventListener("resize", () => {
		if (width !== innerWidth) {
			width = innerWidth;
			alignSearchHeight();
		}
	});
	window.addEventListener("load", alignSearchHeight);
	document.fonts.ready.then(alignSearchHeight);
	alignSearchHeight();
}
