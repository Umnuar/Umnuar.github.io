// Dùng chung cho mọi trang: giao diện sáng tối, lò xo, vài hàm nhỏ.
export const root = document.documentElement;
export const byId = (id) => document.getElementById(id);
export const density = Math.min(devicePixelRatio || 1, 2);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const opaque = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
// real: máy có card đồ họa thật (lens.js kiểm tra).
export const graphics = { real: false };
// Trang có bản tiếng Việt và bản tiếng Anh, đổi qua lại ngay trên trang (language.js).
export let english = root.lang === 'en';
// Gốc của bản đang mở, để các trang con dùng chung đường dẫn.
export let home;
const findHome = () => (home = new URL(english ? '../../en/' : '../../', import.meta.url));
findHome();
// pick('tiếng Việt', 'English') chọn theo tiếng đang mở. t() cũng vậy và ghi lại cả hai bản, để đổi tiếng thì chữ đã hiện ra được thay theo.
export const pick = (vi, en) => (english ? en : vi);
const known = { vi: new Map(), en: new Map() };
export function t(vi, en) {
	known.en.set(vi, en);
	known.vi.set(en, vi);
	return pick(vi, en);
}
export const languages = { vi: 'Tiếng Việt', en: 'English', other: (text) => known[root.lang].get(text) };
const speakers = [];
export const onLanguage = (listener) => speakers.push(listener);
export function setLanguage(lang) {
	root.lang = lang;
	english = lang === 'en';
	findHome();
}
setLanguage.tell = () => speakers.forEach((listener) => listener());
// Đi sang trang khác không tải lại (travel.js). onPage: chạy cho trang đang mở và cho mỗi trang được thêm vào. onShow: chạy mỗi lần đổi trang.
const arrivals = [];
export function onPage(listener) {
	arrivals.push(listener);
	listener(document.querySelector('.page:not(.away, .leaving)') ?? document);
}
onPage.tell = (page) => arrivals.forEach((listener) => listener(page));
const shows = [];
export const onShow = (listener) => shows.push(listener);
onShow.tell = (marked) => shows.forEach((listener) => listener(marked));
// Bỏ dấu tiếng Việt để tìm kiếm.
export const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();

const THEME_KEY = 'umnuar-theme';
// Giao diện: theo hệ thống cho tới khi người xem tự chọn.
const systemDark = matchMedia('(prefers-color-scheme: dark)');
export const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);
const listeners = [];
export const onTheme = (listener) => listeners.push(listener);
function syncTheme() {
	root.classList.toggle('is-dark', isDark());
	for (const listener of listeners) listener();
}
const themeButton = byId('theme-toggle');
themeButton.hidden = false;
systemDark.addEventListener('change', syncTheme);
syncTheme();

export function spring(state, goal, { omega, zeta }, dt) {
	for (let left = dt; left > 0; left -= 1 / 240) {
		const step = Math.min(left, 1 / 240);
		state.v += (omega * omega * (goal - state.x) - 2 * zeta * omega * state.v) * step;
		state.x += state.v * step;
	}
}

// Chặn cú bấm mà trình duyệt tự phát ngay sau khi thả tay.
export function skipClick(element) {
	const swallow = (click) => {
		if (!click.isTrusted) return;
		click.preventDefault();
		click.stopPropagation();
	};
	element.addEventListener('click', swallow, true);
	setTimeout(() => element.removeEventListener('click', swallow, true));
}


// Chép chữ của một phần tử sang canvas, từng ký tự tại đúng chỗ trình duyệt đặt nó.
const range = document.createRange();
export function drawText(context, element, area) {
	const style = getComputedStyle(element);
	context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	const ascent = context.measureText('U').fontBoundingBoxAscent;
	for (const node of element.childNodes) {
		if (node.nodeType !== Node.TEXT_NODE) continue;
		for (let i = 0; i < node.length; i++) {
			range.setStart(node, i);
			range.setEnd(node, i + 1);
			const box = range.getBoundingClientRect();
			if (box.width) context.fillText(node.data[i], box.left - area.left, box.top - area.top + ascent);
		}
	}
	return parseFloat(style.fontSize);
}

export function toggleTheme() {
	root.dataset.theme = isDark() ? 'light' : 'dark';
	try {
		localStorage.setItem(THEME_KEY, root.dataset.theme);
	} catch {}
	syncTheme();
}

// Một vòng sóng kính lan ra từ nút, đi tới đâu trang đổi tới đó. Dùng khi đổi sáng tối và đổi tiếng.
const ring = document.createElement('div');
ring.className = 'sweep';
ring.setAttribute('aria-hidden', 'true');
let latest = null;
export function wave(button, change) {
	if (!document.startViewTransition || calm.matches || opaque.matches) return change();
	const box = button.getBoundingClientRect();
	const seen = box.bottom > 0 && box.top < innerHeight;
	const x = seen ? box.left + box.width / 2 : innerWidth / 2;
	const y = seen ? box.top + box.height / 2 : innerHeight / 2;
	const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
	document.body.append(ring);
	root.style.setProperty('--sweep-x', `${x}px`);
	root.style.setProperty('--sweep-y', `${y}px`);
	root.classList.add('sweeping');
	// Máy không có card đồ họa thì bỏ phần làm mờ và phóng cho nhẹ.
	root.classList.toggle('frosted', graphics.real);
	const turn = (latest = document.startViewTransition(change));
	const parts = [];
	turn.ready
		.then(() => {
			const play = (part, frames, options) => parts.push(root.animate(frames, { duration: 1100, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both', pseudoElement: `::view-transition-${part}`, ...options }));
			// Mép trang mới và vòng kính cùng đi theo --sweep nên không bao giờ lệch nhau.
			const spread = { '--sweep': ['0px', `${reach}px`] };
			play('new(root)', spread);
			play('group(sweep)', spread);
			play('group(sweep)', { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.8, 1] }, { easing: 'linear' });
			play('new(root)', { scale: graphics.real ? [1.05, 1] : [1, 1] });
			// Trang cũ bị sóng đẩy nhẹ ra ngoài.
			play('old(root)', { scale: graphics.real ? [1, 1.03] : [1, 1] });
		})
		.catch(() => {});
	turn.finished
		.catch(() => {})
		.finally(() => {
			// fill: both giữ hiệu ứng lại mãi, không dọn thì lần đổi sau bị chồng lên.
			for (const part of parts) part.cancel();
			if (latest === turn) root.classList.remove('sweeping', 'frosted');
		});
}
export const sweepTheme = () => wave(themeButton, toggleTheme);
themeButton.addEventListener('click', sweepTheme);

// Đổi tiếng thì giữ nguyên mùa hay giờ đang xem thử.
if (location.search) document.querySelector('.tools [hreflang]').search = location.search;
