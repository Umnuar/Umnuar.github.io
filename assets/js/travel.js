import { addView, bring, detach, fetchPage, langAt, pair, pathOf, showShared, translate, viewAt, views } from './language.js';
import { calm, onPage, onShow, root, setLanguage, wave } from './theme.js';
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
				{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`, zIndex: 2, position: 'relative' },
				{ transformOrigin: '0 0', transform: 'none', zIndex: 2, position: 'relative' }
			],
			{ duration: 850, easing: 'cubic-bezier(0.45, 0, 0.15, 1)' }
		);
	});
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
	view.fade?.cancel();
	view.page.classList.remove('leaving', 'away');
	view.page.style.top = '';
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

	const away = () => {
		if (old === current) return;
		old.page.classList.replace('leaving', 'away');
		old.page.style.top = '';
	};
	// Tan chậm để mắt kịp quen: có khi đang ở phần nền đen mà trang mới nền trắng.
	if (calm.matches) away();
	else {
		old.fade = old.page.animate({ opacity: [1, 0] }, { duration: 850, easing: 'cubic-bezier(0.45, 0, 0.4, 1)' });
		old.fade.finished.then(away, () => {});
		fly(twin(view.page), boxes);
	}
	if (!known && view.page.querySelector('.hero')) startHome(hash, spot);
}
// Phần đầu trang 3D, dùng thử và cuối trang chỉ cần khi mở trang chủ. Đợi giọt kính trên thanh chạy xong rồi mới dựng, để không giật.
async function startHome(hash, spot) {
	const landed = scrollY;
	await new Promise((done) => setTimeout(done, calm.matches ? 0 : 950));
	await import('./main.js');
	if (Math.abs(scrollY - landed) < 2) land(hash, spot);
}

async function visit(url, back = false) {
	const turn = ++latest;
	const path = pathOf(url);
	const view = viewAt(path) ?? (await fetchView(path));
	const lang = langAt(view, path);
	if (view.lang !== lang || root.lang !== lang) await pair(view);
	if (turn === latest) show(view, lang, url, back);
}
const plainly = (url) => location.assign(url);
// Mở một địa chỉ: trang của mình thì đổi tại chỗ, nơi khác thì đi như thường.
export function follow(url) {
	const to = new URL(url, location.href);
	const ours = current && to.origin === location.origin && OURS.test(pathOf(to));
	if (!ours) return plainly(to);
	if (viewAt(pathOf(to)) !== current) return void Promise.race([visit(to), late()]).catch(() => plainly(to));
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

if (current) {
	stamp();
	addEventListener('scroll', remember, { passive: true });
	document.addEventListener('click', (event) => {
		const link = event.target.closest?.('a[href]');
		if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target || link.origin !== location.origin) return;
		if (link === current.link) {
			event.preventDefault();
			const lang = link.hreflang;
			const { href } = link;
			const view = current;
			Promise.race([pair(view), late()]).then(() => view === current && wave(link, () => speak(lang, false)), () => plainly(href));
			return;
		}
		const path = pathOf(link.href);
		if (!OURS.test(path) || (viewAt(path) === current && link.hash)) return;
		event.preventDefault();
		follow(link.href);
	});
	// Nút Back và Forward.
	addEventListener('popstate', () => {
		stamp();
		const path = pathOf(location.href);
		if (!OURS.test(path)) return;
		if (viewAt(path) !== current) return void visit(location.href, true).catch(() => location.reload());
		latest++;
		const lang = langAt(current, path);
		if (lang !== root.lang) pair(current).then(() => wave(current.link, () => speak(lang, true)), () => location.reload());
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
		if (!navigator.connection?.saveData) document.querySelectorAll('.bar > a').forEach(ready);
	}, 300);
	document.readyState === 'complete' ? early() : addEventListener('load', early, { once: true });
	for (const type of ['pointerover', 'focusin']) document.addEventListener(type, ({ target }) => {
		const link = target.closest?.('a[href]');
		if (link) ready(link);
	}, { passive: true });
	// Trang vừa mở cũng chuẩn bị sẵn bản tiếng kia.
	onShow(() => setTimeout(() => ready(current.link), 300));
}
