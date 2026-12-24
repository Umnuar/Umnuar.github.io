// Dùng chung cho mọi trang: giao diện sáng tối, lò xo, vài hàm nhỏ.
export const root = document.documentElement;
export const byId = (id) => document.getElementById(id);
export const density = Math.min(devicePixelRatio || 1, 2);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const opaque = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
// Sóng kính và việc máy có card đồ họa thật hay không (sweep.js).
export const graphics = globalThis.sweep;
// Trang có bản tiếng Việt và bản tiếng Anh: t('tiếng Việt', 'English') chọn theo trang đang mở.
export const english = root.lang === 'en';
export const t = (vi, en) => (english ? en : vi);
// Gốc của bản đang mở, để các trang con dùng chung đường dẫn.
export const home = new URL(t('../../', '../../en/'), import.meta.url);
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

// Đổi sáng tối: một vòng sóng kính lan ra từ nút, đi tới đâu trang đổi màu tới đó.
export function toggleTheme() {
	root.dataset.theme = isDark() ? 'light' : 'dark';
	try {
		localStorage.setItem(THEME_KEY, root.dataset.theme);
	} catch {}
	syncTheme();
}
export function sweepTheme() {
	if (!document.startViewTransition || calm.matches || opaque.matches) return toggleTheme();
	const box = themeButton.getBoundingClientRect();
	const from = { x: box.left + box.width / 2, y: box.top + box.height / 2, real: graphics.real };
	graphics.prepare(from);
	graphics.play(document.startViewTransition(toggleTheme), from);
}
themeButton.addEventListener('click', sweepTheme);

// Đổi tiếng thì giữ nguyên mùa hay giờ đang xem thử, và tải sẵn trang kia khi con trỏ tới gần.
const other = document.querySelector('.tools [hreflang]');
if (location.search) other.search = location.search;
if (HTMLScriptElement.supports?.('speculationrules')) {
	const rules = document.createElement('script');
	rules.type = 'speculationrules';
	rules.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: '.tools [hreflang]' }, eagerness: 'moderate' }] });
	document.head.append(rules);
}
