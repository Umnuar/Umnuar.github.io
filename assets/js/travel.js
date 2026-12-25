import { addView, bring, detach, fetchPage, langAt, pair, pathOf, showShared, translate, viewAt, views } from './language.js';
import { busy, calm, hurry, onPage, onShow, root, setLanguage, wave } from './theme.js';
import { say } from './glass.js';

// Đi giữa các trang và đổi tiếng mà không tải lại: thanh điều hướng luôn là một, nên giọt kính chạy trọn đường.
// Trang vừa rời được giữ lại phía trên màn hình, quay về là có ngay. Không tải được thì mở như liên kết thường.
const OURS = /^\/(en\/)?((cai-dat|setup)\/|(du-an|projects)\/[\w-]+\/)?$/;
const WAIT = 2500;
let current = views[0];
let latest = 0;

// Chỗ đang đọc của từng mục trong lịch sử trình duyệt, để nút Back về đúng nơi.
const spots = new Map();
let made = 0;
const mark = () => `${Date.now()}-${++made}`;
let here = null;
const remember = () => spots.set(here, scrollY);
function stamp() {
	here = history.state?.spot ?? mark();
	if (!history.state?.spot) history.replaceState({ ...history.state, spot: here }, '');
}
function enter(url) {
	remember();
	// Địa chỉ biểu tượng viết đầy đủ trước khi đổi thư mục.
	for (const icon of document.querySelectorAll('link[rel="icon"]')) icon.href = icon.href;
	here = mark();
	history.pushState({ spot: here }, '', url);
}

const coming = new Map();
const fetchView = (path) => {
	if (!coming.has(path)) {
		coming.set(path, fetchPage(path).then((source) => viewAt(path) ?? addView(source, path)).catch((error) => {
			coming.delete(path);
			throw error;
		}));
	}
	return coming.get(path);
};
const late = () => new Promise((_, fail) => setTimeout(fail, WAIT));

// Ảnh dự án có ở cả hai trang thì chính ảnh đó bay sang chỗ mới.
const TWINS = [['#xodang .frame', '.frame-xodang'], ['#hoc-may .frame', '.frame-hoc-may']];
const twin = (page) => TWINS.map((pick) => page.querySelector(pick.join()));
const onScreen = ({ top, bottom }) => bottom > 0 && top < innerHeight;
function fly(pictures, boxes) {
	pictures.forEach((picture, index) => {
		const from = boxes[index];
		const to = picture?.getBoundingClientRect();
		if (!from || !to || !onScreen(from) || !onScreen(to)) return;
		picture.animate(
			[
				{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`, zIndex: 9, position: 'relative' },
				{ transformOrigin: '0 0', transform: 'none', zIndex: 9, position: 'relative' }
			],
			{ duration: 850, easing: 'cubic-bezier(0.45, 0, 0.15, 1)' }
		);
	});
}

// Bấm dồn thì nhiều trang cùng đang tan. Trang trên cùng đứng đầu danh sách; phần hiện của mỗi trang trên màn hình
// được giữ nguyên lúc đổi thứ tự, nên quay lại giữa chừng cũng không chớp.
let fading = [];
// Tan chậm để mắt kịp quen: có khi đang ở phần nền đen mà trang mới nền trắng.
const FADE = { duration: 850, easing: 'cubic-bezier(0.45, 0, 0.4, 1)' };
function crossfade(old, view) {
	let left = 1;
	const layers = [...fading, old].map((one) => {
		const opacity = one === old ? 1 : Number(getComputedStyle(one.page).opacity);
		const share = left * opacity;
		left -= share;
		return { one, share };
	});
	left = 1;
	fading = [];
	for (const { one, share } of layers) {
		one.fade?.cancel();
		one.fade = null;
		if (one === view) continue;
		const from = left > 0.001 ? Math.min(1, share / left) : 0;
		left -= share;
		if (calm.matches || from < 0.02) {
			park(one);
			continue;
		}
		fading.push(one);
		one.page.style.zIndex = 9 - Math.min(8, fading.length);
		one.fade = one.page.animate({ opacity: [from, 0] }, FADE);
		one.fade.finished.then(() => {
			fading = fading.filter((other) => other !== one);
			park(one);
		}, () => {});
	}
}
function park({ page }) {
	page.classList.replace('leaving', 'away');
	page.style.top = page.style.zIndex = '';
}

function land(hash, spot) {
	const target = !spot && hash && document.getElementById(decodeURIComponent(hash.slice(1)));
	if (target) target.scrollIntoView({ behavior: 'instant' });
	else scrollTo({ top: spot ?? 0, behavior: 'instant' });
}
function show(view, lang, url, back) {
	const old = current;
	const { hash } = new URL(url, location.href);
	const top = -scrollY;
	const boxes = twin(old.page).map((picture) => picture?.getBoundingClientRect());
	if (!back) enter(url);
	detach(old);
	detach(view);
	const known = view.page.ownerDocument === document; // trang vừa tải về còn nằm trong tài liệu riêng
	old.page.style.top = `${top}px`;
	old.page.classList.add('leaving');
	crossfade(old, view);
	view.page.classList.remove('leaving', 'away');
	view.page.style.top = view.page.style.zIndex = '';
	if (!known) old.page.after(view.page);
	current = view;
	if (view.changes) bring(view, lang);
	const turned = root.lang !== lang;
	if (turned) translate(lang);
	showShared(view);
	if (turned) setLanguage.tell();
	const spot = back ? spots.get(here) : undefined;
	if (!known) onPage.tell(view.page);
	land(hash, spot);
	// Trang cài đặt tự mở đúng dự án theo địa chỉ.
	if (known && hash && spot === undefined) dispatchEvent(new HashChangeEvent('hashchange'));
	onShow.tell(view.shared[lang].marked);
	say(document.title);

	if (!calm.matches) fly(twin(view.page), boxes);
	if (view.page.querySelector('.hero')) startHome(view, hash, spot);
}
// Phần đầu trang 3D, dùng thử và cuối trang chỉ có ở trang chủ. Đang đọc trang khác thì dựng sẵn nó phía ngoài màn hình,
// để lúc mở ra là đủ mọi thứ, không có gì hiện muộn rồi đẩy nội dung nhảy chỗ.
let homeReady = Boolean(document.querySelector('.hero'));
let building = null;
let homeTimer = 0;
const build = () => (building ??= import('./main.js').then(() => (homeReady = true)));
async function warm() {
	if (homeReady || building) return;
	const view = await fetchView(root.lang === 'en' ? '/en/' : '/');
	if (view.page.ownerDocument !== document) {
		detach(view);
		view.page.classList.add('away');
		current.page.after(view.page);
		onPage.tell(view.page);
	}
	await build();
}
// Bấm về trang chủ trước khi kịp dựng sẵn: đợi giọt kính trên thanh chạy xong rồi mới dựng, để không giật.
async function startHome(view, hash, spot) {
	if (homeReady) return;
	const landed = scrollY;
	if (!building) {
		clearTimeout(homeTimer);
		await new Promise((done) => (homeTimer = setTimeout(done, calm.matches ? 0 : 950)));
		// Chỉ ghé qua rồi đi ngay thì để lần sau.
		if (current !== view || homeReady) return;
	}
	await build();
	if (current === view && Math.abs(scrollY - landed) < 2) land(hash, spot);
}

async function prepare(path) {
	const view = viewAt(path) ?? (await fetchView(path));
	const lang = langAt(view, path);
	if (view.lang !== lang || root.lang !== lang) await pair(view);
	return { view, lang };
}
async function visit(url, back = false, link = null) {
	const turn = ++latest;
	const path = pathOf(url);
	const loading = prepare(path);
	// Chỉ việc tải trang mới bị giới hạn thời gian, đợi sóng chạy nốt thì không tính.
	const { view, lang } = await (back ? loading : Promise.race([loading, late()]));
	if (building && !homeReady && view.page.querySelector('.hero')) await Promise.race([building, new Promise((done) => setTimeout(done, 400))]);
	while (busy()) await hurry();
	// Trong lúc đợi mà trang vừa đổi tiếng thì đường dẫn của nút đã bấm cũng đổi theo.
	if (turn === latest && link?.isConnected && link.href !== String(url)) return follow(link.href, link);
	if (turn === latest && view !== current) show(view, lang, url, back);
}
const plainly = (url) => location.assign(url);
// Mở một địa chỉ: trang của mình thì đổi tại chỗ, nơi khác thì đi như thường.
export function follow(url, link) {
	const to = new URL(url, location.href);
	const ours = current && to.origin === location.origin && OURS.test(pathOf(to));
	if (!ours) return plainly(to);
	if (viewAt(pathOf(to)) !== current) {
		const turn = latest + 1;
		return void visit(to, false, link).catch(() => turn === latest && plainly(to)); // đã bấm sang nơi khác thì thôi
	}
	latest++; // cú bấm trước còn đang đợi thì bỏ
	if (to.hash) return plainly(to);
	scrollTo({ top: 0 });
}

// Đang đọc phần nào thì đổi tiếng xong vẫn ở đúng phần đó, dù chữ dài ngắn khác nhau.
function hold() {
	const line = innerHeight * 0.4;
	const part = scrollY > 40 && [...current.page.querySelectorAll('.hero, .opening, .project, .part, footer')].findLast((one) => one.getBoundingClientRect().top <= line);
	if (!part) return () => {};
	const box = part.getBoundingClientRect();
	const share = (line - box.top) / box.height;
	return () => {
		const now = part.getBoundingClientRect();
		scrollTo({ top: scrollY + now.top + share * now.height - line, behavior: 'instant' });
	};
}
function speak(lang, back) {
	if (root.lang === lang) return;
	const settle = hold();
	// Địa chỉ đổi trước, vì các đường dẫn trong bản kia tính từ địa chỉ của nó.
	if (!back) enter(current.paths[lang]);
	translate(lang);
	showShared(current);
	setLanguage.tell();
	if (!back) settle();
}

async function swap(lang) {
	const view = current;
	const { link } = view;
	const { href } = link;
	try {
		await Promise.race([pair(view), late()]);
	} catch {
		return plainly(href);
	}
	while (busy(link)) await hurry();
	// Trong lúc đợi mà đã sang trang khác thì đổi tiếng ở trang đó.
	if (view !== current) return root.lang === lang ? undefined : swap(lang);
	const to = (tongue) => () => view === current && speak(tongue, false);
	wave(link, to(lang), to(lang === 'en' ? 'vi' : 'en'));
}

if (current) {
	stamp();
	addEventListener('scroll', remember, { passive: true });
	document.addEventListener('click', (event) => {
		const link = event.target.closest?.('a[href]');
		if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target || link.origin !== location.origin) return;
		if (link === current.link) {
			event.preventDefault();
			return void swap(root.lang === 'en' ? 'vi' : 'en');
		}
		const path = pathOf(link.href);
		if (!OURS.test(path)) return;
		if (viewAt(path) === current && link.hash) return void latest++;
		event.preventDefault();
		follow(link.href, link);
	});
	// Nút Back và Forward.
	addEventListener('popstate', () => {
		stamp();
		const path = pathOf(location.href);
		if (!OURS.test(path)) return;
		if (viewAt(path) !== current) return void visit(location.href, true).catch(() => location.reload());
		latest++;
		const lang = langAt(current, path);
		if (lang !== root.lang) pair(current).then(async () => {
			while (busy()) await hurry();
			// Đợi xong mà đã bấm tiếp đi nơi khác thì thôi.
			const now = langAt(current, pathOf(location.href));
			if (now && now !== root.lang) wave(current.link, () => speak(now, true), () => speak(now === 'en' ? 'vi' : 'en', false));
		}).catch(() => location.reload());
	});
	// Phím Tab đầu tiên: nhảy tới nội dung của trang đang mở.
	document.querySelector('.skip').addEventListener('click', () => {
		const main = current.page.querySelector('main');
		main.tabIndex = -1;
		main.focus({ preventScroll: true });
	});

	// Tải sẵn: bản tiếng kia, và những trang có trên thanh điều hướng. Trang khác thì khi con trỏ tới gần.
	const ready = (link) => {
		if (link === current.link) return pair(current).catch(() => {});
		const path = link.origin === location.origin && pathOf(link.href);
		if (path && OURS.test(path) && !viewAt(path)) fetchView(path).catch(() => {});
	};
	const early = () => setTimeout(() => {
		ready(current.link);
		if (navigator.connection?.saveData) return;
		document.querySelectorAll('.bar > a').forEach(ready);
		setTimeout(() => warm().catch(() => {}), 700);
	}, 300);
	document.readyState === 'complete' ? early() : addEventListener('load', early, { once: true });
	for (const type of ['pointerover', 'focusin']) document.addEventListener(type, ({ target }) => {
		const link = target.closest?.('a[href]');
		if (link) ready(link);
	}, { passive: true });
	// Trang vừa mở cũng chuẩn bị sẵn bản tiếng kia.
	onShow(() => setTimeout(() => ready(current.link), 300));
}
