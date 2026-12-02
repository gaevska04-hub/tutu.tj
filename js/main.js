import { translations } from "./translations.js?v=20261117";
import * as TutuLinks from "./tutu-links.js?v=20261117";
import * as TutuDialogs from "./dialog.js?v=20261117";
import * as TutuAnalytics from "./analytics.js?v=20261117";
import { initMetrika } from "./metrika.js?v=20261117";
import { initCityPicker } from "./city-picker.js?v=20261117";
import { initFooter } from "./footer.js?v=20261117";
import { initSearchLayout } from "./search-layout.js?v=20261117";
import { initLanguageSwitch } from "./language-switch.js?v=20261117";
import { initLivePrices } from "./live-prices.js?v=20261117";
initMetrika();
TutuAnalytics.initAnalytics();
let cityPicker = null,
	livePrices = null;

const q = (s, c = document) => c.querySelector(s),
	qa = (s, c = document) => [...c.querySelectorAll(s)];
const today = new Date();
today.setHours(0, 0, 0, 0);
const add = (n) => {
	const d = new Date(today);
	d.setDate(d.getDate() + n);
	return toISO(d);
};
q("#dateOut").dataset.date = add(7);
q("#dateBack").dataset.date = "";
qa(".tab").forEach(
	(b) =>
		(b.onclick = () => {
			closeHotelGuests();
			closePassengers();
			closeCalendar();
			qa(".tab").forEach((x) => x.classList.remove("active"));
			b.classList.add("active");
			q(".top-plane").dataset.mode = b.dataset.mode;
			q("#search").classList.toggle(
				"hotel-mode",
				b.dataset.mode === "hotel",
			);
			q("#hotelSearchGrid").hidden = b.dataset.mode !== "hotel";
			q("#from").setCustomValidity("");
			populateCities();
			renderDateButtons();
			cityPicker?.refresh();
		}),
);
q("#swap").onclick = () => {
	const a = q("#from"),
		b = q("#to"),
		v = a.value;
	a.value = b.value;
	b.value = v;
	q("#from").setCustomValidity("");
	cityPicker?.refresh();
};
q("#search").onsubmit = (e) => {
	e.preventDefault();
	if (q(".tab.active").dataset.mode === "hotel") {
		submitHotelSearch();
		return;
	}
	q("#from").setCustomValidity("");
	if (!q("#dateOut").dataset.date) {
		openCalendar("dateOut");
		return;
	}
	try {
		if (q("#dateOut").dataset.dateEnd) {
			openFlexibleResults();
			TutuAnalytics.search(q(".tab.active").dataset.mode);
			return;
		}
		const url = TutuLinks.buildSearchUrl({
			mode: q(".tab.active").dataset.mode,
			from: q("#from").value,
			to: q("#to").value,
			dateOut: q("#dateOut").dataset.date,
			dateBack: q("#dateBack").dataset.date,
			roundTrip: Boolean(q("#dateBack").dataset.date),
			adults,
			children,
		});
		TutuAnalytics.search(q(".tab.active").dataset.mode, url);
	} catch (error) {
		const lang = q("#lang").value;
		const messages = {
			ru: "Выберите разные города отправления и прибытия",
			tj: "Шаҳрҳои гуногуни рафтан ва расиданро интихоб кунед",
			en: "Choose different departure and arrival cities",
		};
		q("#from").setCustomValidity(messages[lang]);
		cityPicker
			? cityPicker.reportError(messages[lang])
			: q("#from").reportValidity();
	}
};
q("#from").addEventListener("change", () => q("#from").setCustomValidity(""));
q("#to").addEventListener("change", () => q("#from").setCustomValidity(""));

const rates = { TJS: 1, RUB: 8.2, USD: 0.091 },
	symbols = { TJS: "TJS", RUB: "₽", USD: "$" };
let officialRates = null;
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
		acceptNode: (n) => {
			const p = n.parentElement;
			return n.nodeValue.trim() &&
				p &&
				!p.closest("script,style,.price,[data-dynamic]")
				? NodeFilter.FILTER_ACCEPT
				: NodeFilter.FILTER_REJECT;
		},
	}),
	textNodes = [];
while (walker.nextNode()) {
	const n = walker.currentNode,
		v = n.nodeValue,
		m = v.match(/^(\s*)(.*?)(\s*)$/s);
	textNodes.push({ n, ru: m[2].replace(/\s+/g, " "), pre: m[1], post: m[3] });
}
const cities = [
	{
		id: "dushanbe",
		region: "tj",
		iata: "DYU",
		ru: "Душанбе",
		tj: "Душанбе",
		en: "Dushanbe",
	},
	{
		id: "khujand",
		region: "tj",
		iata: "LBD",
		ru: "Худжанд",
		tj: "Хуҷанд",
		en: "Khujand",
	},
	{
		id: "kulob",
		region: "tj",
		iata: "TJU",
		ru: "Куляб",
		tj: "Кӯлоб",
		en: "Kulob",
	},
	{
		id: "bokhtar",
		region: "tj",
		iata: "KQT",
		ru: "Бохтар",
		tj: "Бохтар",
		en: "Bokhtar",
	},
	{
		id: "khorugh",
		region: "tj",
		iata: "none",
		ru: "Хорог",
		tj: "Хоруғ",
		en: "Khorugh",
	},
	{
		id: "istaravshan",
		region: "tj",
		iata: "none",
		ru: "Истаравшан",
		tj: "Истаравшан",
		en: "Istaravshan",
	},
	{
		id: "panjakent",
		region: "tj",
		iata: "none",
		ru: "Пенджикент",
		tj: "Панҷакент",
		en: "Panjakent",
	},
	{
		id: "tursunzoda",
		region: "tj",
		iata: "none",
		ru: "Турсунзаде",
		tj: "Турсунзода",
		en: "Tursunzoda",
	},
	{
		id: "hisor",
		region: "tj",
		iata: "none",
		ru: "Гиссар",
		tj: "Ҳисор",
		en: "Hisor",
	},
	{
		id: "vakhdat",
		region: "tj",
		iata: "none",
		ru: "Вахдат",
		tj: "Ваҳдат",
		en: "Vahdat",
	},
	{
		id: "iskanderkul",
		region: "tj",
		iata: "none",
		ru: "Искандеркуль",
		tj: "Искандаркӯл",
		en: "Iskanderkul",
	},
	{
		id: "tashkent",
		region: "central",
		iata: "TAS",
		ru: "Ташкент",
		tj: "Тошканд",
		en: "Tashkent",
	},
	{
		id: "samarkand",
		region: "central",
		iata: "SKD",
		ru: "Самарканд",
		tj: "Самарқанд",
		en: "Samarkand",
	},
	{
		id: "bukhara",
		region: "central",
		iata: "BHK",
		ru: "Бухара",
		tj: "Бухоро",
		en: "Bukhara",
	},
	{
		id: "almaty",
		region: "central",
		iata: "ALA",
		ru: "Алматы",
		tj: "Алмаато",
		en: "Almaty",
	},
	{
		id: "astana",
		region: "central",
		iata: "NQZ",
		ru: "Астана",
		tj: "Остона",
		en: "Astana",
	},
	{
		id: "bishkek",
		region: "central",
		iata: "FRU",
		ru: "Бишкек",
		tj: "Бишкек",
		en: "Bishkek",
	},
	{
		id: "osh",
		region: "central",
		iata: "OSS",
		ru: "Ош",
		tj: "Ӯш",
		en: "Osh",
	},
	{
		id: "ashgabat",
		region: "central",
		iata: "ASB",
		ru: "Ашхабад",
		tj: "Ашқобод",
		en: "Ashgabat",
	},
	{
		id: "moscow",
		region: "world",
		iata: "SVO",
		ru: "Москва",
		tj: "Москва",
		en: "Moscow",
	},
	{
		id: "petersburg",
		region: "world",
		iata: "LED",
		ru: "Санкт-Петербург",
		tj: "Санкт-Петербург",
		en: "Saint Petersburg",
	},
	{
		id: "yekaterinburg",
		region: "world",
		iata: "SVX",
		ru: "Екатеринбург",
		tj: "Екатеринбург",
		en: "Yekaterinburg",
	},
	{
		id: "novosibirsk",
		region: "world",
		iata: "OVB",
		ru: "Новосибирск",
		tj: "Новосибирск",
		en: "Novosibirsk",
	},
	{
		id: "kazan",
		region: "world",
		iata: "KZN",
		ru: "Казань",
		tj: "Қазон",
		en: "Kazan",
	},
	{
		id: "sochi",
		region: "world",
		iata: "AER",
		ru: "Сочи",
		tj: "Сочи",
		en: "Sochi",
	},
	{
		id: "istanbul",
		region: "world",
		iata: "IST",
		ru: "Стамбул",
		tj: "Истанбул",
		en: "Istanbul",
	},
	{
		id: "dubai",
		region: "world",
		iata: "DXB",
		ru: "Дубай",
		tj: "Дубай",
		en: "Dubai",
	},
	{
		id: "tehran",
		region: "world",
		iata: "IKA",
		ru: "Тегеран",
		tj: "Теҳрон",
		en: "Tehran",
	},
	{
		id: "delhi",
		region: "world",
		iata: "DEL",
		ru: "Дели",
		tj: "Деҳлӣ",
		en: "Delhi",
	},
	{
		id: "baku",
		region: "world",
		iata: "GYD",
		ru: "Баку",
		tj: "Боку",
		en: "Baku",
	},
	{
		id: "urumqi",
		region: "world",
		iata: "URC",
		ru: "Урумчи",
		tj: "Урумчӣ",
		en: "Urumqi",
	},
	{
		id: "beijing",
		region: "world",
		iata: "PEK",
		ru: "Пекин",
		tj: "Пекин",
		en: "Beijing",
	},
];
cities.push(
	...[
		{
			id: "urgut",
			ru: "Ургут",
			tj: "Ургут",
			en: "Urgut",
			region: "central",
			iata: "none",
		},
		{
			id: "andijan",
			ru: "Андижан",
			tj: "Андижан",
			en: "Andijan",
			region: "central",
			iata: "AZN",
		},
		{
			id: "namangan",
			ru: "Наманган",
			tj: "Наманган",
			en: "Namangan",
			region: "central",
			iata: "NMA",
		},
		{
			id: "fergana",
			ru: "Фергана",
			tj: "Фергана",
			en: "Fergana",
			region: "central",
			iata: "FEG",
		},
		{
			id: "kokand",
			ru: "Коканд",
			tj: "Коканд",
			en: "Kokand",
			region: "central",
			iata: "OQN",
		},
		{
			id: "karshi",
			ru: "Карши",
			tj: "Карши",
			en: "Karshi",
			region: "central",
			iata: "KSQ",
		},
		{
			id: "termez",
			ru: "Термез",
			tj: "Термез",
			en: "Termez",
			region: "central",
			iata: "TMJ",
		},
		{
			id: "navoi",
			ru: "Навои",
			tj: "Навои",
			en: "Navoi",
			region: "central",
			iata: "NVI",
		},
		{
			id: "urgench",
			ru: "Ургенч",
			tj: "Ургенч",
			en: "Urgench",
			region: "central",
			iata: "UGC",
		},
		{
			id: "nukus",
			ru: "Нукус",
			tj: "Нукус",
			en: "Nukus",
			region: "central",
			iata: "NCU",
		},
		{
			id: "shymkent",
			ru: "Шымкент",
			tj: "Шымкент",
			en: "Shymkent",
			region: "central",
			iata: "CIT",
		},
		{
			id: "karaganda",
			ru: "Караганда",
			tj: "Караганда",
			en: "Karaganda",
			region: "central",
			iata: "KGF",
		},
		{
			id: "aktobe",
			ru: "Актобе",
			tj: "Актобе",
			en: "Aktobe",
			region: "central",
			iata: "AKX",
		},
		{
			id: "aktau",
			ru: "Актау",
			tj: "Актау",
			en: "Aktau",
			region: "central",
			iata: "SCO",
		},
		{
			id: "atyrau",
			ru: "Атырау",
			tj: "Атырау",
			en: "Atyrau",
			region: "central",
			iata: "GUW",
		},
		{
			id: "taraz",
			ru: "Тараз",
			tj: "Тараз",
			en: "Taraz",
			region: "central",
			iata: "DMB",
		},
		{
			id: "pavlodar",
			ru: "Павлодар",
			tj: "Павлодар",
			en: "Pavlodar",
			region: "central",
			iata: "PWQ",
		},
		{
			id: "kostanay",
			ru: "Костанай",
			tj: "Костанай",
			en: "Kostanay",
			region: "central",
			iata: "KSN",
		},
		{
			id: "ufa",
			ru: "Уфа",
			tj: "Уфа",
			en: "Ufa",
			region: "world",
			iata: "UFA",
		},
		{
			id: "samara",
			ru: "Самара",
			tj: "Самара",
			en: "Samara",
			region: "world",
			iata: "KUF",
		},
		{
			id: "saratov",
			ru: "Саратов",
			tj: "Саратов",
			en: "Saratov",
			region: "world",
			iata: "RTW",
		},
		{
			id: "volgograd",
			ru: "Волгоград",
			tj: "Волгоград",
			en: "Volgograd",
			region: "world",
			iata: "VOG",
		},
		{
			id: "astrakhan",
			ru: "Астрахань",
			tj: "Астрахань",
			en: "Astrakhan",
			region: "world",
			iata: "ASF",
		},
		{
			id: "orenburg",
			ru: "Оренбург",
			tj: "Оренбург",
			en: "Orenburg",
			region: "world",
			iata: "REN",
		},
		{
			id: "chelyabinsk",
			ru: "Челябинск",
			tj: "Челябинск",
			en: "Chelyabinsk",
			region: "world",
			iata: "CEK",
		},
		{
			id: "tyumen",
			ru: "Тюмень",
			tj: "Тюмень",
			en: "Tyumen",
			region: "world",
			iata: "TJM",
		},
		{
			id: "omsk",
			ru: "Омск",
			tj: "Омск",
			en: "Omsk",
			region: "world",
			iata: "OMS",
		},
		{
			id: "krasnoyarsk",
			ru: "Красноярск",
			tj: "Красноярск",
			en: "Krasnoyarsk",
			region: "world",
			iata: "KJA",
		},
		{
			id: "irkutsk",
			ru: "Иркутск",
			tj: "Иркутск",
			en: "Irkutsk",
			region: "world",
			iata: "IKT",
		},
		{
			id: "perm",
			ru: "Пермь",
			tj: "Пермь",
			en: "Perm",
			region: "world",
			iata: "PEE",
		},
		{
			id: "nizhnyNovgorod",
			ru: "Нижний Новгород",
			tj: "Нижний Новгород",
			en: "Nizhny Novgorod",
			region: "world",
			iata: "GOJ",
		},
		{
			id: "voronezh",
			ru: "Воронеж",
			tj: "Воронеж",
			en: "Voronezh",
			region: "world",
			iata: "VOZ",
		},
		{
			id: "rostov",
			ru: "Ростов-на-Дону",
			tj: "Ростов-на-Дону",
			en: "Rostov-on-Don",
			region: "world",
			iata: "ROV",
		},
		{
			id: "krasnodar",
			ru: "Краснодар",
			tj: "Краснодар",
			en: "Krasnodar",
			region: "world",
			iata: "KRR",
		},
		{
			id: "mineralnyeVody",
			ru: "Минеральные Воды",
			tj: "Минеральные Воды",
			en: "Mineralnye Vody",
			region: "world",
			iata: "MRV",
		},
		{
			id: "surgut",
			ru: "Сургут",
			tj: "Сургут",
			en: "Surgut",
			region: "world",
			iata: "SGC",
		},
		{
			id: "vladivostok",
			ru: "Владивосток",
			tj: "Владивосток",
			en: "Vladivostok",
			region: "world",
			iata: "VVO",
		},
		{
			id: "khabarovsk",
			ru: "Хабаровск",
			tj: "Хабаровск",
			en: "Khabarovsk",
			region: "world",
			iata: "KHV",
		},
		{
			id: "kaliningrad",
			ru: "Калининград",
			tj: "Калининград",
			en: "Kaliningrad",
			region: "world",
			iata: "KGD",
		},
		{
			id: "kulundu",
			ru: "Кулунду",
			tj: "Кулунду",
			en: "Kulundu",
			region: "central",
			iata: "none",
		},
		{
			id: "isfara",
			ru: "Исфара",
			tj: "Исфара",
			en: "Isfara",
			region: "tj",
			iata: "none",
		},
		{
			id: "kanibadam",
			ru: "Канибадам",
			tj: "Канибадам",
			en: "Konibodom",
			region: "tj",
			iata: "none",
		},
		{
			id: "dangara",
			ru: "Дангара",
			tj: "Дангара",
			en: "Danghara",
			region: "tj",
			iata: "none",
		},
		{
			id: "nurek",
			ru: "Нурек",
			tj: "Нурек",
			en: "Norak",
			region: "tj",
			iata: "none",
		},
	],
);
const groupNames = {
	ru: {
		tj: "Таджикистан",
		central: "Центральная Азия",
		world: "Другие страны",
	},
	tj: {
		tj: "Тоҷикистон",
		central: "Осиёи Марказӣ",
		world: "Кишварҳои дигар",
	},
	en: { tj: "Tajikistan", central: "Central Asia", world: "Other countries" },
};
function populateCities() {
	if (q(".tab.active").dataset.mode === "hotel") return;
	const lang = q("#lang").value,
		mode = q(".tab.active").dataset.mode,
		air = mode === "air",
		from = q("#from"),
		to = q("#to"),
		fromValue = from.value || "dushanbe",
		toValue = to.value || "moscow";
	for (const select of [from, to]) {
		select.replaceChildren();
		for (const region of ["tj", "central", "world"]) {
			const group = document.createElement("optgroup");
			group.label = groupNames[lang][region];
			cities
				.filter(
					(c) => c.region === region && TutuLinks.hasCity(mode, c.id),
				)
				.forEach((c) => {
					const option = document.createElement("option");
					option.value = c.id;
					option.textContent =
						c[lang] + (air ? " (" + c.iata + ")" : "");
					group.append(option);
				});
			select.append(group);
		}
	}
	from.value = cities.some(
		(c) => c.id === fromValue && TutuLinks.hasCity(mode, c.id),
	)
		? fromValue
		: "moscow";
	to.value = cities.some(
		(c) => c.id === toValue && TutuLinks.hasCity(mode, c.id),
	)
		? toValue
		: "dushanbe";
	cityPicker?.refresh();
}
const calendarLocale = {
	ru: {
		months: [
			"январь",
			"февраль",
			"март",
			"апрель",
			"май",
			"июнь",
			"июль",
			"август",
			"сентябрь",
			"октябрь",
			"ноябрь",
			"декабрь",
		],
		short: [
			"янв",
			"фев",
			"мар",
			"апр",
			"май",
			"июн",
			"июл",
			"авг",
			"сен",
			"окт",
			"ноя",
			"дек",
		],
		week: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
	},
	tj: {
		months: [
			"январ",
			"феврал",
			"март",
			"апрел",
			"май",
			"июн",
			"июл",
			"август",
			"сентябр",
			"октябр",
			"ноябр",
			"декабр",
		],
		short: [
			"янв",
			"фев",
			"мар",
			"апр",
			"май",
			"июн",
			"июл",
			"авг",
			"сен",
			"окт",
			"ноя",
			"дек",
		],
		week: ["Дш", "Сш", "Чш", "Пш", "Ҷм", "Шб", "Яш"],
	},
	en: {
		months: [
			"January",
			"February",
			"March",
			"April",
			"May",
			"June",
			"July",
			"August",
			"September",
			"October",
			"November",
			"December",
		],
		short: [
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec",
		],
		week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
	},
};
let flexibleCalendar = false,
	rangePicking = false;
let activeDateField = null,
	viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
function fromISO(iso) {
	return new Date(iso + "T00:00:00");
}
function toISO(date) {
	const y = date.getFullYear(),
		m = String(date.getMonth() + 1).padStart(2, "0"),
		d = String(date.getDate()).padStart(2, "0");
	return y + "-" + m + "-" + d;
}
function formatDate(iso) {
	const lang = q("#lang").value,
		d = fromISO(iso),
		day = (d.getDay() + 6) % 7,
		l = calendarLocale[lang];
	return l.week[day] + ", " + d.getDate() + " " + l.short[d.getMonth()];
}
function syncTripMode() {
	const mode = q(".tab.active").dataset.mode,
		oneWay = mode === "train" || mode === "bus";
	q("#search").classList.toggle("one-way", oneWay);
	q("#returnField").hidden = mode !== "air";
	q("#dateBack").disabled = mode !== "air";
	if (mode !== "air") q("#dateBack").dataset.date = "";
	qa('[data-date-field="dateBack"]').forEach((b) => {
		b.disabled = mode !== "air";
		b.closest(".date-picks").hidden = mode !== "air";
	});
	q("#oneWayNote").hidden = !oneWay;
	q("#oneWayNote").textContent = {
		ru: "Поиск в одну сторону",
		tj: "Ҷустуҷӯ ба як самт",
		en: "One-way search",
	}[q("#lang").value];
}
function renderDateButtons() {
	syncTripMode();
	renderHotelDates();
	q("#dateOut").dataset.mobileLabel = {
		ru: "Туда",
		tj: "Рафтан",
		en: "Departure",
	}[q("#lang").value];
	q("#dateBack").dataset.mobileLabel = {
		ru: "Обратно",
		tj: "Бозгашт",
		en: "Return",
	}[q("#lang").value];
	const placeholder = {
		ru: "Выбрать дату",
		tj: "Санаро интихоб кунед",
		en: "Choose date",
	}[q("#lang").value];
	q("#dateOut").textContent = q("#dateOut").dataset.date
		? q("#dateOut").dataset.dateEnd
			? formatRange(
					q("#dateOut").dataset.date,
					q("#dateOut").dataset.dateEnd,
				)
			: formatDate(q("#dateOut").dataset.date)
		: placeholder;
	q("#dateOut").classList.toggle("empty", !q("#dateOut").dataset.date);
	q("#clearOutbound").hidden = !q("#dateOut").dataset.date;
	q("#clearOutbound").setAttribute(
		"aria-label",
		{
			ru: "Убрать дату отправления",
			tj: "Санаи рафтанро тоза кунед",
			en: "Clear departure date",
		}[q("#lang").value],
	);
	q("#dateBack").textContent = q("#dateBack").dataset.date
		? formatDate(q("#dateBack").dataset.date)
		: { ru: "Выбрать дату", tj: "Санаро интихоб кунед", en: "Choose date" }[
				q("#lang").value
			];
	q("#clearReturn").hidden = !q("#dateBack").dataset.date;
	q("#dateBack").classList.toggle("empty", !q("#dateBack").dataset.date);
	q("#clearReturn").setAttribute(
		"aria-label",
		{
			ru: "Убрать обратную дату",
			tj: "Санаи бозгаштро тоза кунед",
			en: "Clear return date",
		}[q("#lang").value],
	);
}
function minCalendarDate() {
	if (activeDateField === "hotelCheckOut") {
		const date = fromISO(q("#hotelCheckIn").dataset.date);
		date.setDate(date.getDate() + 1);
		return date > today ? date : today;
	}
	if (activeDateField === "dateBack") {
		const out = fromISO(
			q("#dateOut").dataset.dateEnd || q("#dateOut").dataset.date,
		);
		return out > today ? out : today;
	}
	return today;
}
function renderCalendar() {
	const lang = q("#lang").value,
		l = calendarLocale[lang],
		grid = q("#calendarGrid"),
		week = q("#weekdays"),
		min = minCalendarDate();
	q("#monthTitle").textContent =
		l.months[viewDate.getMonth()] + " " + viewDate.getFullYear();
	week.replaceChildren();
	l.week.forEach((name) => {
		const s = document.createElement("span");
		s.textContent = name;
		week.append(s);
	});
	grid.replaceChildren();
	const first =
			(new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() +
				6) %
			7,
		days = new Date(
			viewDate.getFullYear(),
			viewDate.getMonth() + 1,
			0,
		).getDate(),
		selected = q("#" + activeDateField).dataset.date;
	for (let i = 0; i < first; i++) {
		const b = document.createElement("button");
		b.className = "day blank";
		b.disabled = true;
		grid.append(b);
	}
	for (let i = 1; i <= days; i++) {
		const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), i),
			iso = toISO(date),
			b = document.createElement("button");
		b.type = "button";
		b.className = "day";
		b.textContent = i;
		if (+date === +today) b.classList.add("today");
		if (iso === selected) b.classList.add("selected");
		const start = q("#dateOut").dataset.date,
			end = q("#dateOut").dataset.dateEnd;
		if (activeDateField === "dateOut" && end && iso >= start && iso <= end)
			b.classList.add(
				iso === start || iso === end ? "range-edge" : "in-range",
			);
		if (date < min) b.disabled = true;
		b.onclick = () => selectCalendarDate(date);
		grid.append(b);
	}
	q("#prevMonth").disabled =
		viewDate.getFullYear() === min.getFullYear() &&
		viewDate.getMonth() === min.getMonth();
	q("#calendarModes").hidden = activeDateField !== "dateOut";
	q("#exactDateMode").classList.toggle("active", !flexibleCalendar);
	q("#flexDateMode").classList.toggle("active", flexibleCalendar);
	q("#calendarDone").hidden = !(
		activeDateField === "dateOut" &&
		flexibleCalendar &&
		q("#dateOut").dataset.dateEnd
	);
	q("#calendarHint").textContent =
		activeDateField === "dateOut" && flexibleCalendar
			? {
					ru: rangePicking
						? "Выберите последний день возможного вылета"
						: "Выберите первый и последний день возможного вылета",
					tj: rangePicking
						? "Рӯзи охирини парвози имконпазирро интихоб кунед"
						: "Рӯзҳои аввал ва охирини парвозро интихоб кунед",
					en: rangePicking
						? "Choose the last possible departure day"
						: "Choose the first and last possible departure day",
				}[lang]
			: {
					ru: "Выберите дату поездки",
					tj: "Санаи сафарро интихоб кунед",
					en: "Choose your travel date",
				}[lang];
	if (
		q("#calendarOverlay").classList.contains("open") &&
		!q("#calendarOverlay").contains(document.activeElement)
	)
		TutuDialogs.focus(q("#calendarOverlay"));
}
function openCalendar(field) {
	activeDateField = field;
	flexibleCalendar =
		field === "dateOut" && Boolean(q("#dateOut").dataset.dateEnd);
	rangePicking = false;
	const chosen = fromISO(
		q("#" + field).dataset.date ||
			q("#dateOut").dataset.date ||
			toISO(today),
	);
	viewDate = new Date(chosen.getFullYear(), chosen.getMonth(), 1);
	q("#calendarOverlay").classList.add("open");
	q("#calendarOverlay").setAttribute("aria-hidden", "false");
	renderCalendar();
	TutuDialogs.open(q("#calendarOverlay"), q("#" + field));
}
function closeCalendar() {
	TutuDialogs.close(q("#calendarOverlay"));
	activeDateField = null;
}
function selectCalendarDate(date) {
	const iso = toISO(date);
	if (
		activeDateField === "hotelCheckIn" ||
		activeDateField === "hotelCheckOut"
	) {
		q("#" + activeDateField).dataset.date = iso;
		if (
			activeDateField === "hotelCheckIn" &&
			q("#hotelCheckOut").dataset.date <= iso
		) {
			const next = new Date(date);
			next.setDate(next.getDate() + 1);
			q("#hotelCheckOut").dataset.date = toISO(next);
		}
		renderHotelDates();
		closeCalendar();
		return;
	}
	if (activeDateField === "dateOut" && flexibleCalendar) {
		const out = q("#dateOut");
		if (!rangePicking) {
			out.dataset.date = iso;
			out.dataset.dateEnd = "";
			rangePicking = true;
		} else {
			const start = out.dataset.date;
			out.dataset.date = iso < start ? iso : start;
			out.dataset.dateEnd = iso < start ? start : iso;
			rangePicking = false;
		}
		if (
			q("#dateBack").dataset.date &&
			q("#dateBack").dataset.date <
				(out.dataset.dateEnd || out.dataset.date)
		)
			q("#dateBack").dataset.date = "";
		renderDateButtons();
		renderCalendar();
		return;
	}
	q("#" + activeDateField).dataset.date = iso;
	if (activeDateField === "dateOut") {
		q("#dateOut").dataset.dateEnd = "";
		if (
			q("#dateBack").dataset.date &&
			fromISO(q("#dateBack").dataset.date) < date
		)
			q("#dateBack").dataset.date = "";
	}
	renderDateButtons();
	closeCalendar();
}
function formatRange(start, end) {
	const a = fromISO(start),
		b = fromISO(end),
		l = calendarLocale[q("#lang").value];
	return a.getMonth() === b.getMonth()
		? a.getDate() + "–" + b.getDate() + " " + l.short[b.getMonth()]
		: a.getDate() +
				" " +
				l.short[a.getMonth()] +
				" – " +
				b.getDate() +
				" " +
				l.short[b.getMonth()];
}
q("#exactDateMode").onclick = () => {
	flexibleCalendar = false;
	rangePicking = false;
	q("#dateOut").dataset.dateEnd = "";
	renderDateButtons();
	renderCalendar();
};
q("#flexDateMode").onclick = () => {
	flexibleCalendar = true;
	rangePicking = false;
	renderCalendar();
};
q("#calendarDone").onclick = closeCalendar;
q("#calendarClose").onclick = closeCalendar;
function openFlexibleResults(
	routeFrom = q("#from").value,
	routeTo = q("#to").value,
) {
	const list = q("#flexDays");
	list.replaceChildren();
	const end = fromISO(q("#dateOut").dataset.dateEnd);
	for (
		let day = fromISO(q("#dateOut").dataset.date);
		day <= end;
		day.setDate(day.getDate() + 1)
	) {
		const a = document.createElement("a");
		a.className = "flex-day";
		a.textContent = formatDate(toISO(day));
		a.href = TutuLinks.buildSearchUrl({
			mode: q(".tab.active").dataset.mode,
			from: routeFrom,
			to: routeTo,
			dateOut: toISO(day),
			dateBack: q("#dateBack").dataset.date,
			roundTrip: Boolean(q("#dateBack").dataset.date),
			adults,
			children,
		});
		list.append(a);
	}
	TutuDialogs.open(q("#flexResults"), document.activeElement);
}
function closeFlexibleResults() {
	TutuDialogs.close(q("#flexResults"));
}
q("#closeFlexResults").onclick = closeFlexibleResults;
q("#flexResults").onclick = (e) => {
	if (e.target === q("#flexResults")) closeFlexibleResults();
};
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && q("#flexResults").classList.contains("open"))
		closeFlexibleResults();
});
q("#clearOutbound").onclick = () => {
	q("#dateOut").dataset.date = "";
	q("#dateOut").dataset.dateEnd = "";
	renderDateButtons();
	q("#dateOut").focus();
};
q("#clearReturn").onclick = () => {
	q("#dateBack").dataset.date = "";
	renderDateButtons();
	q("#dateBack").focus();
};
q("#dateOut").onclick = () => openCalendar("dateOut");
q("#dateBack").onclick = () => openCalendar("dateBack");
q("#prevMonth").onclick = () => {
	viewDate.setMonth(viewDate.getMonth() - 1);
	renderCalendar();
};
q("#nextMonth").onclick = () => {
	viewDate.setMonth(viewDate.getMonth() + 1);
	renderCalendar();
};
q("#calendarOverlay").onclick = (e) => {
	if (e.target === q("#calendarOverlay")) closeCalendar();
};
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape") closeCalendar();
});
function renderPrices() {
	livePrices?.render();
	const lang = q("#lang").value,
		locale = lang === "en" ? "en-US" : "ru-RU";
	const format = (value) =>
		new Intl.NumberFormat(locale).format(Math.round(value));
	qa("[data-tjs],[data-rub]").forEach((el) => {
		const rub = el.dataset.rub
			? +el.dataset.rub
			: +el.dataset.tjs * rates.RUB;
		const isOld = el.classList.contains("old"),
			isSave = el.classList.contains("save");
		const prefix = isSave
			? lang === "tj"
				? "Сарфа "
				: lang === "en"
					? "Save "
					: "Экономия "
			: isOld
				? ""
				: lang === "tj"
					? "аз "
					: lang === "en"
						? "from "
						: "от ";
		el.textContent = prefix + format(rub) + " ₽";
		if (!isOld && !isSave) {
			const local = document.createElement("small");
			local.className = "price-local";
			local.dataset.dynamic = "";
			local.textContent = "≈ " + format(rub / rates.RUB) + " TJS";
			el.append(local);
		}
	});
}
function applyLanguage(lang) {
	populateHotelCities();
	renderHotelGuests();
	const copyLabel = {
		ru: "Скопировать промокод INTAVIATUTU",
		tj: "Нусхабардории рамзи тахфифи INTAVIATUTU",
		en: "Copy promo code INTAVIATUTU",
	}[lang];
	q("#copyPromo").setAttribute("aria-label", copyLabel);
	q("#copyPromo").setAttribute("title", copyLabel);
	document.documentElement.lang = lang === "tj" ? "tg" : lang;
	q("#calendarClose").setAttribute(
		"aria-label",
		lang === "tj"
			? "Пӯшидани тақвим"
			: lang === "en"
				? "Close calendar"
				: "Закрыть календарь",
	);
	q("#calendarOverlay [role=dialog]").setAttribute(
		"aria-label",
		lang === "tj"
			? "Интихоби сана"
			: lang === "en"
				? "Choose date"
				: "Выбор даты",
	);
	textNodes.forEach(
		(x) =>
			(x.n.nodeValue =
				x.pre +
				((translations[lang] && translations[lang][x.ru]) || x.ru) +
				x.post),
	);
	populateCities();
	renderDateButtons();
	if (activeDateField) renderCalendar();
	q("#from").setAttribute(
		"aria-label",
		lang === "tj" ? "Аз куҷо" : lang === "en" ? "From" : "Откуда",
	);
	q("#to").setAttribute(
		"aria-label",
		lang === "tj" ? "Ба куҷо" : lang === "en" ? "To" : "Куда",
	);
	q("#swap").setAttribute(
		"aria-label",
		lang === "tj"
			? "Иваз кардани шаҳрҳо"
			: lang === "en"
				? "Swap cities"
				: "Поменять города",
	);
	q("#passengerClose").setAttribute(
		"aria-label",
		lang === "tj" ? "Пӯшидан" : lang === "en" ? "Close" : "Закрыть",
	);
	document.title =
		lang === "tj"
			? "туту — чиптаҳои ҳавопаймо, қатора ва автобус"
			: lang === "en"
				? "туту — flight, train and bus tickets"
				: "туту — билеты между Россией и Таджикистаном";
	renderPrices();
	renderRateWidget();
}
function rateLocale() {
	return q("#lang").value === "en" ? "en-US" : "ru-RU";
}
function renderRateWidget() {
	const lang = q("#lang").value,
		date = q("#ratesDate");
	if (!officialRates) {
		date.textContent =
			lang === "tj"
				? "Қурби нав бор шуда истодааст…"
				: lang === "en"
					? "Loading the latest rate…"
					: "Загружаем актуальный курс…";
		return;
	}
	const d = new Date(officialRates.date),
		formatted = new Intl.DateTimeFormat(rateLocale(), {
			day: "numeric",
			month: "long",
			year: "numeric",
		}).format(d);
	date.textContent =
		lang === "tj"
			? "Қурби расмӣ барои " + formatted
			: lang === "en"
				? "Official rate for " + formatted
				: "Официальный курс на " + formatted;
	q("#usdTjsRate").textContent =
		new Intl.NumberFormat(rateLocale(), {
			minimumFractionDigits: 2,
			maximumFractionDigits: 4,
		}).format(officialRates.usdRub / officialRates.tjsRub) + " TJS";
	q("#rubTjsRate").textContent =
		new Intl.NumberFormat(rateLocale(), {
			minimumFractionDigits: 2,
			maximumFractionDigits: 4,
		}).format(1 / officialRates.tjsRub) + " TJS";
}
async function updateOfficialRates() {
	let cached = null;
	try {
		cached = localStorage.getItem("tutuOfficialRates");
	} catch {}
	if (cached) {
		try {
			officialRates = JSON.parse(cached);
			rates.RUB = officialRates.tjsRub;
			rates.USD = officialRates.tjsRub / officialRates.usdRub;
			renderRateWidget();
			renderPrices();
		} catch (e) {
			try {
				localStorage.removeItem("tutuOfficialRates");
			} catch {}
		}
	}
	if (
		!(
			location.hostname === "tutu.ru" ||
			location.hostname.endsWith(".tutu.ru")
		)
	)
		return;
	try {
		const response = await fetch(
			"https://www.cbr-xml-daily.ru/daily_json.js",
			{ cache: "no-store", credentials: "omit" },
		);
		if (!response.ok) throw new Error("rate request failed");
		const data = await response.json(),
			usd = data.Valute.USD,
			tjs = data.Valute.TJS;
		if (!usd || !tjs) throw new Error("currency missing");
		officialRates = {
			date: data.Date,
			usdRub: usd.Value / usd.Nominal,
			tjsRub: tjs.Value / tjs.Nominal,
		};
		try {
			localStorage.setItem(
				"tutuOfficialRates",
				JSON.stringify(officialRates),
			);
		} catch {}
		rates.RUB = officialRates.tjsRub;
		rates.USD = officialRates.tjsRub / officialRates.usdRub;
		renderRateWidget();
		renderPrices();
	} catch (e) {
		if (!officialRates) {
			const lang = q("#lang").value;
			q("#ratesDate").textContent =
				lang === "tj"
					? "Қурб муваққатан дастнорас аст"
					: lang === "en"
						? "Rate is temporarily unavailable"
						: "Курс временно недоступен";
		}
	}
}

const passengerPicker = q("#passengerPicker"),
	passengerButton = q("#passengerButton");
let adults = 1,
	children = 0;
function updatePassengerSummary() {
	const lang = q("#lang").value,
		total = adults + children;
	let text;
	if (lang === "en")
		text = total === 1 ? "1 passenger" : total + " passengers";
	else if (lang === "tj") text = total + " мусофир";
	else
		text =
			total % 10 === 1 && total % 100 !== 11
				? total + " пассажир"
				: total % 10 >= 2 &&
					  total % 10 <= 4 &&
					  (total % 100 < 12 || total % 100 > 14)
					? total + " пассажира"
					: total + " пассажиров";
	q("#passengerSummary").textContent = text;
	q("#adultCount").textContent = adults;
	q("#childCount").textContent = children;
	qa('[data-passenger="adult"]')[0].disabled = adults === 1;
	qa('[data-passenger="child"]')[0].disabled = children === 0;
}
const passengerPanel = passengerPicker.querySelector(".passenger-panel"),
	passengerBackdrop = document.createElement("div");
passengerBackdrop.className = "passenger-backdrop";
document.body.append(passengerBackdrop);
let passengerScrollY = 0;
function closePassengers() {
	const wasOpen = passengerPicker.classList.contains("open");
	passengerPicker.classList.remove("open");
	passengerButton.setAttribute("aria-expanded", "false");
	passengerPanel.classList.remove("mobile-open");
	passengerPanel.removeAttribute("aria-modal");
	passengerBackdrop.classList.remove("open");
	passengerPicker.append(passengerPanel);
	document.body.classList.remove("passengers-open");
	document.body.style.position = "";
	document.body.style.top = "";
	document.body.style.width = "";
	if (wasOpen) {
		window.scrollTo(0, passengerScrollY);
		passengerButton.focus({ preventScroll: true });
	}
}
function openPassengers() {
	passengerScrollY = scrollY;
	passengerPicker.classList.add("open");
	passengerButton.setAttribute("aria-expanded", "true");
	if (matchMedia("(max-width:650px)").matches) {
		document.body.append(passengerPanel);
		passengerPanel.classList.add("mobile-open");
		passengerPanel.setAttribute("aria-modal", "true");
		passengerBackdrop.classList.add("open");
		document.body.classList.add("passengers-open");
		document.body.style.position = "fixed";
		document.body.style.top = -passengerScrollY + "px";
		document.body.style.width = "100%";
		q("#passengerClose").focus({ preventScroll: true });
	}
}
q("#passengerClose").onclick = closePassengers;
q("#passengerDone").onclick = closePassengers;
passengerBackdrop.onclick = closePassengers;
passengerButton.onclick = () => {
	if (passengerPicker.classList.contains("open")) closePassengers();
	else openPassengers();
};
passengerPanel.addEventListener("keydown", (e) => {
	if (e.key === "Tab" && passengerPanel.classList.contains("mobile-open")) {
		const buttons = [
			...passengerPanel.querySelectorAll("button:not(:disabled)"),
		];
		if (e.shiftKey && document.activeElement === buttons[0]) {
			e.preventDefault();
			buttons.at(-1).focus();
		} else if (!e.shiftKey && document.activeElement === buttons.at(-1)) {
			e.preventDefault();
			buttons[0].focus();
		}
	}
});
qa(".step-btn").forEach(
	(button) =>
		(button.onclick = () => {
			const delta = +button.dataset.delta;
			if (button.dataset.passenger === "adult")
				adults = Math.min(9, Math.max(1, adults + delta));
			else children = Math.min(9, Math.max(0, children + delta));
			updatePassengerSummary();
		}),
);
document.addEventListener("click", (event) => {
	if (
		passengerPicker.classList.contains("open") &&
		!passengerPicker.contains(event.target) &&
		!passengerPanel.contains(event.target)
	)
		closePassengers();
});
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") closePassengers();
});

const hotelCities = [
	{ id: "moscow", ru: "Москва", tj: "Москва", en: "Moscow", slug: "moscow" },
	{
		id: "petersburg",
		ru: "Санкт-Петербург",
		tj: "Санкт-Петербург",
		en: "Saint Petersburg",
		slug: "saint_petersburg",
	},
	{ id: "sochi", ru: "Сочи", tj: "Сочи", en: "Sochi", slug: "sochi" },
	{ id: "kazan", ru: "Казань", tj: "Қазон", en: "Kazan", slug: "kazan" },
	{
		id: "kaliningrad",
		ru: "Калининград",
		tj: "Калининград",
		en: "Kaliningrad",
		slug: "kaliningrad",
	},
	{
		id: "ekaterinburg",
		ru: "Екатеринбург",
		tj: "Екатеринбург",
		en: "Yekaterinburg",
		slug: "ekaterinburg",
	},
	{
		id: "novosibirsk",
		ru: "Новосибирск",
		tj: "Новосибирск",
		en: "Novosibirsk",
		slug: "novosibirsk",
	},
	{ id: "samara", ru: "Самара", tj: "Самара", en: "Samara", slug: "samara" },
	{
		id: "krasnodar",
		ru: "Краснодар",
		tj: "Краснодар",
		en: "Krasnodar",
		slug: "krasnodar",
	},
	{ id: "ufa", ru: "Уфа", tj: "Уфа", en: "Ufa", slug: "ufa" },
	{
		id: "rostov",
		ru: "Ростов-на-Дону",
		tj: "Ростов-на-Дону",
		en: "Rostov-on-Don",
		slug: "rostov_na_donu",
	},
	{
		id: "nizhny",
		ru: "Нижний Новгород",
		tj: "Нижний Новгород",
		en: "Nizhny Novgorod",
		slug: "nizhny_novgorod",
	},
];
let hotelAdults = 2,
	hotelChildAges = [];
function populateHotelCities() {
	const select = q("#hotelCity"),
		value = select.value || "moscow";
	select.replaceChildren();
	for (const city of hotelCities) {
		const option = document.createElement("option");
		option.value = city.id;
		option.textContent = city[q("#lang").value];
		select.append(option);
	}
	select.value = value;
	cityPicker?.refresh();
}
function renderHotelDates() {
	for (const id of ["hotelCheckIn", "hotelCheckOut"]) {
		const button = q("#" + id);
		if (button)
			button.textContent = button.dataset.date
				? formatDate(button.dataset.date)
				: {
						ru: "Выбрать дату",
						tj: "Санаро интихоб кунед",
						en: "Choose date",
					}[q("#lang").value];
	}
}
q("#hotelCheckIn").dataset.date = add(7);
q("#hotelCheckOut").dataset.date = add(8);
q("#hotelCheckIn").onclick = () => openCalendar("hotelCheckIn");
q("#hotelCheckOut").onclick = () => openCalendar("hotelCheckOut");
const hotelGuestPanel = q("#hotelGuestPanel"),
	hotelGuestHome = q(".hotel-guests-field"),
	hotelGuestButton = q("#hotelGuestButton"),
	hotelBackdrop = document.createElement("div");
hotelBackdrop.className = "passenger-backdrop";
document.body.append(hotelBackdrop);
let hotelGuestScroll = 0;
function renderHotelGuests() {
	const total = hotelAdults + hotelChildAges.length,
		lang = q("#lang").value;
	q("#hotelGuestSummary").textContent =
		lang === "en"
			? total + (total === 1 ? " guest" : " guests")
			: lang === "tj"
				? total + " меҳмон"
				: total +
					(total % 10 === 1 && total % 100 !== 11
						? " гость"
						: total % 10 >= 2 &&
							  total % 10 <= 4 &&
							  (total % 100 < 12 || total % 100 > 14)
							? " гостя"
							: " гостей");
	q("#hotelAdultCount").textContent = hotelAdults;
	q("#hotelAdultMinus").disabled = hotelAdults <= 1;
	q("#hotelAdultPlus").disabled = hotelAdults >= 6;
	q("#hotelAddChild").disabled = hotelChildAges.length >= 4;
	const wrap = q("#hotelChildren");
	wrap.replaceChildren();
	hotelChildAges.forEach((age, i) => {
		const row = document.createElement("div");
		row.className = "hotel-child-row";
		const select = document.createElement("select");
		select.setAttribute(
			"aria-label",
			{ ru: "Возраст ребёнка", tj: "Синни кӯдак", en: "Child age" }[
				lang
			] +
				" " +
				(i + 1),
		);
		for (let n = 0; n < 18; n++) {
			const o = document.createElement("option");
			o.value = n;
			o.textContent =
				lang === "en"
					? n === 0
						? "Under 1 year"
						: n + " years"
					: lang === "tj"
						? n === 0
							? "То 1 сол"
							: n + " сол"
						: n === 0
							? "До 1 года"
							: n +
								" " +
								(n === 1
									? "год"
									: n >= 2 && n <= 4
										? "года"
										: "лет");
			select.append(o);
		}
		select.value = age;
		select.onchange = () => {
			hotelChildAges[i] = +select.value;
		};
		const remove = document.createElement("button");
		remove.type = "button";
		remove.textContent = "×";
		remove.setAttribute(
			"aria-label",
			{
				ru: "Убрать ребёнка",
				tj: "Хориҷ кардани кӯдак",
				en: "Remove child",
			}[lang] +
				" " +
				(i + 1),
		);
		remove.onclick = () => {
			hotelChildAges.splice(i, 1);
			renderHotelGuests();
		};
		row.append(select, remove);
		wrap.append(row);
	});
}
function closeHotelGuests() {
	if (!q("#hotelGuestPanel")) return;
	const wasOpen = hotelGuestPanel.classList.contains("open");
	hotelGuestPanel.classList.remove("open", "mobile-open");
	hotelGuestPanel.removeAttribute("aria-modal");
	hotelGuestButton.setAttribute("aria-expanded", "false");
	hotelBackdrop.classList.remove("open");
	hotelGuestHome.append(hotelGuestPanel);
	if (wasOpen) {
		document.body.classList.remove("passengers-open");
		document.body.style.position = "";
		document.body.style.top = "";
		document.body.style.width = "";
		window.scrollTo(0, hotelGuestScroll);
		hotelGuestButton.focus({ preventScroll: true });
	}
}
function openHotelGuests() {
	closePassengers();
	hotelGuestScroll = scrollY;
	hotelGuestPanel.classList.add("open");
	hotelGuestButton.setAttribute("aria-expanded", "true");
	if (matchMedia("(max-width:650px)").matches) {
		document.body.append(hotelGuestPanel);
		hotelGuestPanel.classList.add("mobile-open");
		hotelGuestPanel.setAttribute("aria-modal", "true");
		hotelBackdrop.classList.add("open");
		document.body.classList.add("passengers-open");
		document.body.style.position = "fixed";
		document.body.style.top = -hotelGuestScroll + "px";
		document.body.style.width = "100%";
		q("#hotelGuestClose").focus({ preventScroll: true });
	}
}
hotelGuestButton.onclick = () =>
	hotelGuestPanel.classList.contains("open")
		? closeHotelGuests()
		: openHotelGuests();
q("#hotelGuestDone").onclick =
	q("#hotelGuestClose").onclick =
	hotelBackdrop.onclick =
		closeHotelGuests;
q("#hotelAdultMinus").onclick = () => {
	hotelAdults = Math.max(1, hotelAdults - 1);
	renderHotelGuests();
};
q("#hotelAdultPlus").onclick = () => {
	hotelAdults = Math.min(6, hotelAdults + 1);
	renderHotelGuests();
};
q("#hotelAddChild").onclick = () => {
	if (hotelChildAges.length < 4) {
		hotelChildAges.push(0);
		renderHotelGuests();
		q("#hotelChildren select:last-of-type")?.focus();
	}
};
document.addEventListener("click", (e) => {
	if (
		hotelGuestPanel.classList.contains("open") &&
		!hotelGuestHome.contains(e.target) &&
		!hotelGuestPanel.contains(e.target)
	)
		closeHotelGuests();
});
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape") closeHotelGuests();
});
function submitHotelSearch() {
	const city = hotelCities.find((c) => c.id === q("#hotelCity").value),
		checkIn = q("#hotelCheckIn").dataset.date,
		checkOut = q("#hotelCheckOut").dataset.date;
	if (!city) {
		q("#hotelCityInput").focus();
		return;
	}
	if (!checkIn) {
		openCalendar("hotelCheckIn");
		return;
	}
	if (!checkOut || checkOut <= checkIn) {
		openCalendar("hotelCheckOut");
		return;
	}
	closeHotelGuests();
	const url = new URL("https://hotel.tutu.ru/c_russia/" + city.slug + "/");
	url.searchParams.set("check_in", checkIn);
	url.searchParams.set("check_out", checkOut);
	url.searchParams.set(
		"room[0]",
		hotelAdults + "." + hotelChildAges.join("-"),
	);
	TutuAnalytics.search("hotel", url.href);
}
populateHotelCities();
renderHotelGuests();
renderHotelDates();
q("#lang").onchange = (e) => {
	applyLanguage(e.target.value);
	updatePassengerSummary();
};
populateCities();
renderDateButtons();
updatePassengerSummary();
updateOfficialRates();

const quickPickContainer = q(".quick-picks"),
	quickPickGroups = [...quickPickContainer.children];
const pickTargets = ["#from", "#to", "#dateOut", "#dateBack"];
const compactSearch = matchMedia("(max-width:1100px)");
function placeQuickPicks() {
	quickPickGroups.forEach((group, i) => {
		if (compactSearch.matches)
			q(pickTargets[i]).closest(".field").append(group);
		else quickPickContainer.append(group);
	});
	quickPickContainer.hidden = compactSearch.matches;
}
compactSearch.addEventListener("change", placeQuickPicks);
placeQuickPicks();
qa("[data-city-field]").forEach(
	(button) =>
		(button.onclick = () => {
			q("#" + button.dataset.cityField).value = button.dataset.city;
			q("#from").setCustomValidity("");
			cityPicker?.refresh();
		}),
);

q("#copyPromo").onclick = async () => {
	const messages = {
		ru: [
			"Промокод скопирован",
			"Не удалось скопировать. Промокод: INTAVIATUTU",
		],
		tj: [
			"Рамзи тахфиф нусхабардорӣ шуд",
			"Нусхабардорӣ нашуд. Рамзи тахфиф: INTAVIATUTU",
		],
		en: ["Promo code copied", "Could not copy. Promo code: INTAVIATUTU"],
	};
	try {
		await navigator.clipboard.writeText("INTAVIATUTU");
		q("#promoStatus").textContent = messages[q("#lang").value][0];
	} catch {
		q("#promoStatus").textContent = messages[q("#lang").value][1];
	}
};
const fareList = q("#fareCards");
function updateFareControls() {
	q("#farePrev").disabled = fareList.scrollLeft <= 2;
	q("#fareNext").disabled =
		fareList.scrollLeft + fareList.clientWidth >= fareList.scrollWidth - 2;
	const names = {
		ru: ["Предыдущие маршруты", "Следующие маршруты"],
		tj: ["Масирҳои қаблӣ", "Масирҳои оянда"],
		en: ["Previous routes", "Next routes"],
	}[q("#lang").value];
	q("#farePrev").setAttribute("aria-label", names[0]);
	q("#fareNext").setAttribute("aria-label", names[1]);
}
for (const [id, direction] of [
	["farePrev", -1],
	["fareNext", 1],
])
	q("#" + id).onclick = () =>
		fareList.scrollBy({
			left:
				direction *
				(fareList.querySelector(".fare-card").offsetWidth + 16),
			behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
				? "instant"
				: "smooth",
		});
fareList.addEventListener("scroll", updateFareControls, { passive: true });
window.addEventListener("resize", updateFareControls);
q("#lang").addEventListener("change", updateFareControls);
document.fonts.ready.then(updateFareControls);
updateFareControls();

qa("[data-date-field]").forEach(
	(button) =>
		(button.onclick = () => {
			let date = new Date(today);
			date.setDate(date.getDate() + Number(button.dataset.offset));
			if (
				button.dataset.dateField === "dateBack" &&
				date <
					fromISO(
						q("#dateOut").dataset.dateEnd ||
							q("#dateOut").dataset.date,
					)
			)
				date = fromISO(
					q("#dateOut").dataset.dateEnd || q("#dateOut").dataset.date,
				);
			q("#" + button.dataset.dateField).dataset.date = toISO(date);
			if (button.dataset.dateField === "dateOut")
				q("#dateOut").dataset.dateEnd = "";
			if (
				button.dataset.dateField === "dateOut" &&
				q("#dateBack").dataset.date &&
				fromISO(q("#dateBack").dataset.date) < date
			)
				q("#dateBack").dataset.date = "";
			renderDateButtons();
		}),
);

cityPicker = initCityPicker({ cities, hotelCities });
initFooter();
initSearchLayout();
initLanguageSwitch();
livePrices = initLivePrices({ getRubRate: () => rates.RUB });
