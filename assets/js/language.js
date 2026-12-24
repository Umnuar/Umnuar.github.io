import { languages, root, setLanguage, wave } from './theme.js';

// Đổi tiếng Việt, tiếng Anh ngay trên trang đang mở: tải sẵn trang kia rồi thay chữ tại chỗ, nên bấm là sóng chạy liền.
// Hai bản có cùng khung HTML, chỉ khác chữ và vài thuộc tính. Tệp này phải chạy trước những tệp chèn thêm nội dung.
const link = document.querySelector('.tools [hreflang]');
// Trang 404 không có bản tiếng Anh, nút ở đó chỉ là liên kết thường.
const paired = !document.querySelector('meta[name="robots"][content="noindex"]');

const read = (page) => {
	const elements = [...page.head.querySelectorAll('title, meta[content], link[rel="canonical"]'), ...page.body.querySelectorAll('*')];
	const texts = [];
	const walker = page.createTreeWalker(page.body, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode);
	return { elements, texts, title: page.title };
};
const mine = read(document);
const original = mine.texts.map((node) => node.data);
const names = mine.elements.map((element) => element.localName).join();
const address = (url) => new URL(url).pathname.replace(/index\.html$/, '');
const pages = { [root.lang]: location.pathname + location.search };
let changes = null;

async function load() {
	const lang = link.hreflang;
	const url = new URL(link.href);
	const reply = await fetch(url);
	if (!reply.ok) throw new Error(reply.status);
	const theirs = read(new DOMParser().parseFromString(await reply.text(), 'text/html'));
	if (theirs.texts.length !== original.length || theirs.elements.map((element) => element.localName).join() !== names) throw new Error('khác khung');
	const found = [];
	// Mỗi chỗ khác nhau: [phần tử hoặc nút chữ, tên thuộc tính, chữ của từng bản].
	const note = (place, name, here, there) => here !== there && found.push({ place, name, [root.lang]: here, [lang]: there });
	mine.texts.forEach((node, i) => note(node, null, original[i], theirs.texts[i].data));
	mine.elements.forEach((element, i) => {
		if (element === link) return;
		const other = theirs.elements[i];
		const here = before.get(element);
		// hidden là việc của script: có nút chỉ hiện khi JavaScript chạy được.
		for (const name of new Set([...Object.keys(here), ...other.getAttributeNames()])) if (name !== 'hidden') note(element, name, here[name] ?? null, other.getAttribute(name));
	});
	found.titles = { [root.lang]: mine.title, [lang]: theirs.title };
	pages[lang] = url.pathname + url.search;
	changes = found;
}
// Thuộc tính lúc trang vừa mở, trước khi các phần khác sửa.
const before = new Map(mine.elements.map((element) => [element, Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]))]));

// Đang đọc phần nào thì đổi tiếng xong vẫn ở đúng phần đó, dù chữ dài ngắn khác nhau.
const parts = [...document.querySelectorAll('.hero, .opening, .project, .part, footer')];
function hold() {
	const line = innerHeight * 0.4;
	const part = scrollY > 40 && parts.findLast((one) => one.getBoundingClientRect().top <= line);
	if (!part) return () => {};
	const box = part.getBoundingClientRect();
	const share = (line - box.top) / box.height;
	return () => {
		const now = part.getBoundingClientRect();
		scrollTo({ top: scrollY + now.top + share * now.height - line, behavior: 'instant' });
	};
}

function change(lang, travel) {
	const from = root.lang;
	if (lang === from) return;
	const back = hold();
	// Địa chỉ đổi trước, vì các đường dẫn trong bản kia tính từ địa chỉ của nó.
	for (const icon of document.querySelectorAll('link[rel="icon"]')) icon.href = icon.href;
	if (!travel) history.pushState(null, '', pages[lang]);
	const done = new Set();
	for (const one of changes) {
		const { place, name } = one;
		// Chỗ nào script đã viết lại thì để phần dưới lo.
		if ((name ? place.getAttribute(name) : place.data) !== one[from]) continue;
		if (!name) place.data = one[lang];
		else if (one[lang] === null) place.removeAttribute(name);
		else place.setAttribute(name, one[lang]);
		done.add(place);
	}
	document.title = changes.titles[lang];
	setLanguage(lang);
	link.href = pages[from];
	link.hreflang = link.lang = from;
	link.textContent = languages[from];
	// Chữ do script viết ra: t() đã ghi lại cả hai bản.
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) {
		const node = walker.currentNode;
		if (done.has(node)) continue;
		if (node.nodeType === Node.TEXT_NODE) {
			const text = languages.other(node.data);
			if (text) node.data = text;
		} else {
			for (const name of ['aria-label', 'title', 'placeholder']) {
				const text = node.hasAttribute(name) && languages.other(node.getAttribute(name));
				if (text) node.setAttribute(name, text);
			}
		}
	}
	setLanguage.tell();
	if (!travel) back();
}

if (paired) {
	let loading = null;
	const ready = () => (loading ??= load().catch(() => (loading = null)));
	const early = () => setTimeout(ready, 300);
	document.readyState === 'complete' ? early() : addEventListener('load', early, { once: true });
	link.addEventListener('pointerenter', ready);
	link.addEventListener('click', async (event) => {
		if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		if (!changes) await Promise.race([ready(), new Promise((late) => setTimeout(late, 2500))]);
		if (!changes) return location.assign(link.href);
		const lang = link.hreflang;
		wave(link, () => change(lang, false));
	});
	// Nút Back và Forward giữa hai bản.
	addEventListener('popstate', () => {
		const lang = Object.keys(pages).find((one) => address(new URL(pages[one], location.origin)) === address(location.href));
		if (changes && lang && lang !== root.lang) wave(link, () => change(lang, true));
	});
}
