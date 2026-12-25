// Dùng chung cho mọi trang: giao diện sáng tối, lò xo, vài hàm nhỏ.
export const root = document.documentElement;
export const byId = (id) => document.getElementById(id);
export const density = Math.min(devicePixelRatio || 1, 2);
// Điện thoại xoay ngang: màn hình rất thấp. Cùng điều kiện với main.css.
export const flat = matchMedia('(orientation: landscape) and (min-width: 480px) and (max-height: 480px)');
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
// Safari và Firefox bỏ backdrop-filter của những thứ nằm trong ảnh chụp trang, nên ở đó thanh điều hướng đứng thành lớp riêng, có kính riêng trên làn sóng.
// Canvas 3D ở đó cũng phải giữ hình (preserveDrawingBuffer), không thì trong ảnh chụp nó trống trơn.
export const apart = !/Chrome\//.test(navigator.userAgent);
// Safari hiện canvas 3D ra màn hình ngay cả khi trang cũ còn đang đứng yên chờ chụp, nên ở đó đợi sóng bắt đầu lan rồi mới vẽ màu mới.
let shot = null;
export const snapping = () => Boolean(shot);
export const afterSnap = (job) => (shot ? void shot.then(job, job) : job());
let running = null;
const frame = () => new Promise((done) => requestAnimationFrame(done));
// Làn sóng đang chạy mà cần đi chỗ khác thì cho nó chạy nốt thật nhanh, không cắt ngang.
export async function hurry() {
	// Đợi xong mà có sóng khác vừa bắt đầu thì đợi tiếp.
	while (running) {
		running.pace = 4;
		for (const part of running.parts) part.updatePlaybackRate(running.back ? -4 : 4);
		await running.done;
	}
}
export const busy = (button) => Boolean(running) && running.button !== button;
// change đổi trang, undo đổi ngược lại. Bấm lại đúng nút đó khi sóng còn chạy thì sóng quay đầu từ chỗ đang tới.
export function wave(button, change, undo) {
	if (!document.startViewTransition || calm.matches || opaque.matches) return change();
	if (busy(button)) return void hurry().then(() => wave(button, change, undo));
	// Sóng vừa tới nơi, đang dọn: đợi xong rồi mới tính lượt này.
	if (running?.closing) return void running.done.then(() => wave(button, change, undo));
	if (running) {
		running.back = !running.back;
		for (const part of running.parts) part.updatePlaybackRate(running.back ? -running.pace : running.pace);
		return;
	}
	const box = button.getBoundingClientRect();
	const seen = box.bottom > 0 && box.top < innerHeight;
	const x = seen ? box.left + box.width / 2 : innerWidth / 2;
	const y = seen ? box.top + box.height / 2 : innerHeight / 2;
	const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
	document.body.append(ring);
	root.style.setProperty('--sweep-x', `${x}px`);
	root.style.setProperty('--sweep-y', `${y}px`);
	const bar = document.querySelector('.bar').getBoundingClientRect();
	root.style.setProperty('--bar-x', `${x - bar.left}px`);
	root.style.setProperty('--bar-y', `${y - bar.top}px`);
	root.classList.add('sweeping');
	root.classList.toggle('apart', apart);
	// Máy không có card đồ họa thì bỏ phần làm mờ và phóng cho nhẹ.
	root.classList.toggle('frosted', graphics.real);
	const turn = document.startViewTransition(() => {
		root.classList.add('caught');
		return change();
	});
	if (apart) shot = turn.ready.then(() => new Promise((done) => setTimeout(done, 200)));
	shot?.then(() => (shot = null), () => (shot = null));
	const now = (running = { button, parts: [], back: false, pace: 1 });
	const play = (part, frames, options) => root.animate(frames, { duration: 1100, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both', pseudoElement: `::view-transition-${part}`, ...options });
	const run = async () => {
		await turn.ready;
		// Mép trang mới và vòng kính cùng đi theo --sweep nên không bao giờ lệch nhau.
		const spread = { '--sweep': ['0px', `${reach}px`] };
		const parts = [
			play('new(root)', spread),
			play('group(sweep)', spread),
			play('group(sweep)', { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.8, 1] }, { easing: 'linear' }),
			play('new(root)', { scale: graphics.real ? [1.05, 1] : [1, 1] }),
			// Trang cũ bị sóng đẩy nhẹ ra ngoài.
			play('old(root)', { scale: graphics.real ? [1, 1.03] : [1, 1] })
		];
		if (apart) parts.push(play('new(bar)', spread), play('old(bar)', spread));
		now.parts = parts;
		now.played = parts;
		// Giữ ảnh chụp trên màn hình cho tới khi trang bên dưới đã đổi lại xong.
		const keep = play('old(root)', { opacity: [1, 1] });
		keep.pause();
		for (const part of parts) part.updatePlaybackRate(now.back ? -now.pace : now.pace);
		// Quay đầu thì finished được hẹn lại, nên đợi tới khi mọi phần thật sự dừng.
		while (parts.some(({ playState }) => playState === 'running')) await Promise.all(parts.map(({ finished }) => finished));
		now.parts = [];
		now.closing = true;
		if (now.back) {
			undo();
			await frame();
			await frame();
		}
		root.classList.remove('caught');
		if (apart) await frame();
		keep.cancel();
	};
	now.done = run()
		// Trình duyệt bỏ ngang (xoay máy, chuyển thẻ): trang đã đổi rồi, nếu đang quay đầu thì đổi lại.
		.catch(() => now.back && turn.updateCallbackDone.then(undo))
		.then(() => turn.finished)
		.catch(() => {})
		.then(() => {
			// fill: both giữ khung cuối tới khi trình duyệt dọn xong ảnh chụp; giờ mới bỏ, không thì trang cũ chớp lại một nhịp.
			now.played?.forEach((part) => part.cancel());
			root.classList.remove('sweeping', 'frosted', 'apart', 'caught');
			running = null;
		});
}
// Lúc sóng chạy, trình duyệt phủ ảnh chụp lên cả trang nên cú bấm rơi vào <html>. Tự tìm xem tay đang ở trên nút nào.
let press = null;
addEventListener('pointerdown', ({ target, clientX, clientY, isPrimary }) => (press = running && target === root && isPrimary ? { clientX, clientY } : null), { passive: true });
addEventListener('pointerup', ({ clientX, clientY }) => {
	if (!press || Math.hypot(clientX - press.clientX, clientY - press.clientY) > 10) return;
	press = null;
	const under = (element) => [...element.getClientRects()].some(({ left, right, top, bottom }) => clientX >= left && clientX <= right && clientY >= top && clientY <= bottom);
	const buttons = [...document.querySelectorAll('.bar > :is(a, button)'), ...document.querySelectorAll('.page:not(.away, .leaving) :is(a[href], button, summary)')];
	buttons.find((element) => under(element) && getComputedStyle(element).visibility === 'visible')?.click();
}, { passive: true });
export const sweepTheme = () => wave(themeButton, toggleTheme, toggleTheme);
themeButton.addEventListener('click', sweepTheme);

// Đổi tiếng thì giữ nguyên mùa hay giờ đang xem thử.
if (location.search) document.querySelector('.tools [hreflang]').search = location.search;
