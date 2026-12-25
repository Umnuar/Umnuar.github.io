import { calm, graphics, opaque } from './theme.js';

// Sang trang khác: trang mới hiện ra trong một vòng sóng kính lan từ nút vừa bấm, như lúc đổi sáng tối. Cả hai trang đều là trang thật,
// không phải ảnh chụp, nên thanh điều hướng vẫn là kính và vẫn bấm được trong lúc sóng chạy.
// Trang đang hiện xếp thành chồng, từ dưới lên. Mở trang chưa có trong chồng thì nó lan ra ở trên cùng.
// Quay lại trang còn nằm dưới thì những sóng phía trên thu về nút của chúng, từ đúng chỗ đang tới.
const SPREAD = { duration: 1600, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both' };
let stack = [];
export const showing = (view) => stack.some((layer) => layer.view === view);

function rest({ view, parts, ring }) {
	parts?.forEach((part) => part.cancel());
	ring?.remove();
	view.page.classList.remove('stacked', 'spreading');
	view.page.style.zIndex = '';
}
function park(layer) {
	rest(layer);
	layer.view.page.classList.replace('leaving', 'away');
	layer.view.page.style.top = '';
}
// Một sóng vừa tới nơi: lan hết màn hình thì mọi trang bên dưới đã khuất, thu hết về nút thì chính trang của nó khuất.
function settle(layer) {
	const at = stack.indexOf(layer);
	if (at < 0 || layer.parts[0].playState !== 'finished') return;
	if (layer.back) park(...stack.splice(at, 1));
	else {
		stack.splice(0, at).forEach(park);
		rest(layer);
		layer.parts = layer.ring = null;
	}
	arrange();
}
function arrange() {
	if (stack.length === 1 && !stack[0].parts) stack.splice(0).forEach(rest);
	stack.forEach(({ view, ring }, index) => {
		view.page.classList.add('stacked');
		view.page.style.zIndex = index + 1;
		if (ring) ring.style.zIndex = index + 1;
	});
}
// Tâm sóng đứng yên trên màn hình dù trang đang cuộn.
const centre = ({ view, y }) => view.page.style.setProperty('--down', `${y - view.page.getBoundingClientRect().top}px`);
addEventListener('scroll', () => {
	for (const layer of stack) if (layer.parts) centre(layer);
}, { passive: true });

function start(view, { x, y }) {
	const { page } = view;
	const ring = document.createElement('div');
	ring.className = graphics.real ? 'swell frosted' : 'swell';
	ring.setAttribute('aria-hidden', 'true');
	document.body.append(ring);
	const layer = { view, ring, y, back: false };
	for (const element of [page, ring]) element.style.setProperty('--sweep-x', `${x}px`);
	ring.style.setProperty('--sweep-y', `${y}px`);
	centre(layer);
	page.classList.add('spreading');
	const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
	const spread = { '--sweep': ['0px', `${reach}px`] };
	layer.parts = [page.animate(spread, SPREAD), ring.animate(spread, SPREAD), ring.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.8, 1] }, { ...SPREAD, easing: 'linear' })];
	layer.parts[0].onfinish = () => settle(layer);
	return layer;
}
const head = (layer, back) => {
	if (!layer.parts || layer.back === back) return;
	layer.back = back;
	for (const part of layer.parts) part.updatePlaybackRate(back ? -1 : 1);
};
// Gọi khi trang mới đã nằm đúng chỗ và trang cũ đã đứng yên phía sau.
export function swell(old, view, from) {
	if (calm.matches || opaque.matches) {
		const all = stack.splice(0);
		all.forEach((layer) => (layer.view === view ? rest(layer) : park(layer)));
		if (!all.some((layer) => layer.view === old)) park({ view: old });
		return;
	}
	if (!stack.length) stack.push({ view: old });
	const at = stack.findIndex((layer) => layer.view === view);
	if (at < 0) stack.push(start(view, from));
	else {
		head(stack[at], false);
		centre(stack[at]);
		stack.slice(at + 1).forEach((layer) => head(layer, true));
	}
	arrange();
}
// Trang đang lùi đi vẫn nhìn thấy được nhưng không bấm được nữa. Riêng nút ở góc trên thì trang nào cũng có, nên chuyển sang nút của trang mới.
document.addEventListener('click', (event) => {
	const page = event.target.closest?.('.page.leaving');
	if (!page) return;
	event.preventDefault();
	event.stopImmediatePropagation();
	const tool = event.target.closest('.tools > *');
	if (tool) document.querySelector('.page:not(.away, .leaving) .tools').children[[...tool.parentNode.children].indexOf(tool)].click();
}, true);
