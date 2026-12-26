import { languages, root, setLanguage } from './theme.js';

// Mỗi trang đã mở là một "view": khung nội dung .page của nó, và phần khác nhau giữa bản tiếng Việt với bản tiếng Anh.
// Hai bản có cùng khung HTML, chỉ khác chữ và vài thuộc tính. Tệp này phải chạy trước những tệp chèn thêm nội dung.
export const views = [];
export const pathOf = (url) => new URL(url, location.href).pathname.replace(/index\.html$/, '');

// Phần nằm ngoài .page thì trang nào cũng dùng chung: tên trang, mô tả, thanh điều hướng.
const SHARED = 'head > title, head > meta[content], head > link[rel="canonical"], .skip, .bar, .bar > a, #theme-toggle';
const sharedOf = (page) => {
	const all = [...page.querySelectorAll(SHARED)];
	const parts = all.map((element) => ({
		text: element.childElementCount ? null : element.textContent,
		values: ['content', 'href', 'aria-label'].map((name) => [name, element.getAttribute(name)])
	}));
	return { parts, marked: all.filter((element) => element.matches('.bar > a')).findIndex((link) => link.hasAttribute('aria-current')) };
};
export function showShared(view) {
	const { parts } = view.shared[view.lang];
	document.querySelectorAll(SHARED).forEach((element, index) => {
		const { text, values } = parts[index];
		if (text !== null && element.textContent !== text) element.textContent = text;
		for (const [name, value] of values) if (value !== null && element.getAttribute(name) !== value) element.setAttribute(name, value);
	});
}

// Đường dẫn viết đầy đủ thì không phụ thuộc trang nào đang đứng tên trên thanh địa chỉ.
const LINKS = ['href', 'src', 'srcset', 'poster'];
const full = (name, value, base) => {
	if (value === null || value.startsWith('#') || !LINKS.includes(name)) return value;
	if (name !== 'srcset') return new URL(value, base).href;
	return value.split(',').map((one) => one.trim().replace(/^\S+/, (url) => new URL(url, base).href)).join(', ');
};
export function detach(view) {
	if (view.detached) return;
	view.detached = true;
	const base = new URL(view.paths[view.lang], location.origin);
	for (const element of view.elements) for (const name of LINKS) if (element.hasAttribute(name)) element.setAttribute(name, full(name, element.getAttribute(name), base));
}

const read = (page) => {
	const texts = [];
	const walker = page.ownerDocument.createTreeWalker(page, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode);
	return { elements: [...page.querySelectorAll('*')], texts };
};
export function addView(source, address) {
	const page = source.querySelector('.page');
	const url = new URL(address, location.href);
	const lang = source.documentElement.lang;
	const link = page.querySelector('.tools [hreflang]');
	const there = new URL(link.getAttribute('href'), url);
	const { elements, texts } = read(page);
	const view = { page, link, lang, elements, texts, changes: null, pairing: null, paths: { [lang]: url.pathname + url.search, [link.hreflang]: there.pathname + there.search }, shared: { [lang]: sharedOf(source) } };
	// Chữ và thuộc tính lúc trang vừa mở, trước khi các phần khác sửa.
	view.original = texts.map((node) => node.data);
	view.before = elements.map((element) => Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value])));
	views.push(view);
	return view;
}
export const viewAt = (path) => views.find(({ paths }) => Object.values(paths).some((one) => pathOf(one) === path));
export const langAt = (view, path) => Object.keys(view.paths).find((lang) => pathOf(view.paths[lang]) === path);

export async function fetchPage(address) {
	const reply = await fetch(address);
	if (!reply.ok) throw new Error(reply.status);
	return new DOMParser().parseFromString(await reply.text(), 'text/html');
}
// Tải bản tiếng kia của một trang và ghi lại từng chỗ khác nhau.
async function load(view) {
	const here = view.lang;
	const there = view.link.hreflang;
	const [from, to] = [here, there].map((lang) => new URL(view.paths[lang], location.origin));
	const source = await fetchPage(to);
	const theirs = read(source.querySelector('.page'));
	const names = ({ elements }) => elements.map((element) => element.localName).join();
	if (theirs.texts.length !== view.texts.length || names(theirs) !== names(view)) throw new Error('khác khung');
	const changes = [];
	// Mỗi chỗ khác nhau: phần tử hoặc nút chữ, tên thuộc tính, chữ của từng bản.
	const note = (place, name, mine, other) => mine !== other && changes.push({ place, name, [here]: mine, [there]: other });
	view.texts.forEach((node, i) => note(node, null, view.original[i], theirs.texts[i].data));
	view.elements.forEach((element, i) => {
		if (element === view.link) return;
		const other = theirs.elements[i];
		// hidden là việc của script: có nút chỉ hiện khi JavaScript chạy được.
		for (const name of new Set([...Object.keys(view.before[i]), ...other.getAttributeNames()])) if (name !== 'hidden') note(element, name, full(name, view.before[i][name] ?? null, from), full(name, other.getAttribute(name), to));
	});
	view.shared[there] = sharedOf(source);
	view.changes = changes;
}
export const pair = (view) => (view.pairing ??= load(view).catch((error) => {
	view.pairing = null;
	throw error;
}));

// Thay phần chữ có sẵn trong HTML của một trang.
export function bring(view, lang, done = new Set()) {
	if (view.lang === lang) return;
	const from = view.lang;
	// Đường dẫn giống nhau ở cả hai bản không nằm trong changes, nên phải viết đầy đủ trước khi địa chỉ gốc đổi.
	detach(view);
	for (const one of view.changes) {
		const { place, name } = one;
		// Chỗ nào script đã viết lại thì để t() lo.
		if (!LINKS.includes(name) && (name ? place.getAttribute(name) : place.data) !== one[from]) continue;
		if (!name) place.data = one[lang];
		else if (one[lang] === null) place.removeAttribute(name);
		else place.setAttribute(name, one[lang]);
		done.add(place);
	}
	view.lang = lang;
	view.link.href = view.paths[from];
	view.link.hreflang = view.link.lang = from;
	view.link.textContent = languages[from];
	done.add(view.link.firstChild);
}
// Đổi tiếng cho mọi trang đang giữ. Trang nào chưa tải xong bản kia thì đổi khi mở tới.
export function translate(lang) {
	const done = new Set();
	for (const view of views) if (view.changes) bring(view, lang, done);
	setLanguage(lang);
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
}

// Trang 404 đứng riêng: không có .page, nút đổi tiếng ở đó chỉ là liên kết thường.
if (document.querySelector('.page')) addView(document, location.href);
