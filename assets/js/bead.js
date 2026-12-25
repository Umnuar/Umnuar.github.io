import { calm, onShow, opaque, spring, t } from './theme.js';

// Giọt kính đi theo con trỏ, tới nút thì ôm khít nút, tới liên kết thì bọc quanh chữ.
// Con trỏ thật vẫn hiện. Đầu trang đã có kính riêng nên giọt này ẩn đi.
// Trên thanh điều hướng cũng vậy, nhưng lúc giọt kính của thanh đang trượt thì nhường chỗ cho nó.
const SIZE = 30;
const LOOSE = { omega: 30, zeta: 0.8 };
const STUCK = { omega: 24, zeta: 1 }; // không nảy quá, để viền không lệch khỏi nút
const mouse = matchMedia('(hover: hover) and (pointer: fine)');

if (mouse.matches) {
	const bead = document.createElement('div');
	bead.className = 'bead';
	bead.setAttribute('aria-hidden', 'true');
	bead.innerHTML = `<span>${t('Xem chuyện', 'Read more')}</span>`;
	document.body.append(bead);
	const state = Object.fromEntries(['x', 'y', 'w', 'h', 'r'].map((key) => [key, { x: 0, v: 0 }]));
	state.w.x = state.h.x = SIZE;
	state.r.x = SIZE / 2;
	let at = null;
	let held = null;
	let hugged = null; // nút đang ôm ở khung hình trước, và khung của nó lúc đó
	let before = null;
	let frame = 0;
	let last = 0;

	const find = (element) => {
		if (!(element instanceof Element) || element.closest('.hero, .finale, .bar.flowing, .sheets, dialog')) return undefined;
		return element.closest('a, button');
	};
	const goal = () => {
		if (held?.classList.contains('frame')) return { x: at.x, y: at.y, w: 124, h: 124, r: 62 };
		if (!held) return { x: at.x, y: at.y, w: SIZE, h: SIZE, r: SIZE / 2 };
		const box = held.getBoundingClientRect();
		const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
		const corner = parseFloat(getComputedStyle(held).borderTopLeftRadius);
		// Nút có hình sẵn thì trùng khít mép nút. Liên kết chỉ có chữ thì chừa đều quanh chữ.
		if (corner) return { x, y, w: box.width, h: box.height, r: Math.min(corner, box.width / 2, box.height / 2) };
		const height = Math.max(box.height, Math.min(box.height + 6, 44));
		return { x, y, w: box.width + 24, h: height, r: Math.min(height / 2, 30) };
	};
	function step(now) {
		if (!at) return void (frame = last = 0);
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		const to = goal();
		const hugging = held && !held.classList.contains('frame') ? held : null;
		// Nút phóng to, đổi chữ hay bị đẩy đi thì viền đi theo ngay, không trễ nhịp nào.
		if (hugging && hugging === hugged) for (const key of Object.keys(state)) state[key].x += to[key] - before[key];
		hugged = hugging;
		before = to;
		let moving = 0;
		for (const key of Object.keys(state)) {
			spring(state[key], to[key], held ? STUCK : LOOSE, dt);
			moving += Math.abs(state[key].x - to[key]) + Math.abs(state[key].v) * 0.02;
		}
		const { x, y, w, h, r } = state;
		bead.style.width = `${Math.max(8, w.x)}px`;
		bead.style.height = `${Math.max(8, h.x)}px`;
		bead.style.borderRadius = `${Math.max(4, r.x)}px`;
		bead.style.transform = `translate(${x.x - w.x / 2}px, ${y.x - h.x / 2}px)`;
		frame = moving > 0.4 || hugging ? requestAnimationFrame(step) : 0;
		if (!frame) last = 0;
	}
	const wake = () => {
		if (!frame && at) frame = requestAnimationFrame(step);
	};
	const look = () => {
		if (document.documentElement.classList.contains('sweeping')) return; // sóng đang chạy thì không biết được dưới chuột là gì
		const under = at && document.elementFromPoint(at.x, at.y);
		const next = under ? find(under) : undefined;
		const shown = Boolean(under) && next !== undefined && !calm.matches && !opaque.matches;
		if (shown && !bead.classList.contains('shown')) {
			// Hiện ra ngay chỗ con trỏ, không bay từ góc màn hình tới.
			Object.assign(state.x, { x: at.x, v: 0 });
			Object.assign(state.y, { x: at.y, v: 0 });
		}
		held = next ?? null;
		bead.classList.toggle('shown', shown);
		bead.classList.toggle('stuck', Boolean(held));
		bead.classList.toggle('named', Boolean(held?.classList.contains('frame')));
		if (shown) wake();
	};
	addEventListener('pointermove', (event) => {
		if (event.pointerType !== 'mouse') return;
		at = { x: event.clientX, y: event.clientY };
		look();
	}, { passive: true });
	addEventListener('scroll', () => at && look(), { passive: true });
	onShow(() => at && look());
	new MutationObserver(() => at && look()).observe(document.querySelector('.bar'), { attributeFilter: ['class'] });
	document.documentElement.addEventListener('pointerleave', () => {
		held = at = null;
		bead.classList.remove('shown');
	});
	addEventListener('pointerdown', () => bead.classList.add('pressed'));
	for (const type of ['pointerup', 'pointercancel', 'dragend']) addEventListener(type, () => bead.classList.remove('pressed'));
}
