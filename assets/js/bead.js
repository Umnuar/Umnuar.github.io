import { calm, opaque, spring, t } from './theme.js';

// Giọt kính đi theo con trỏ, tới nút hay liên kết thì dính vào và ôm lấy nó.
// Con trỏ thật vẫn hiện. Đầu trang và thanh điều hướng đã có kính riêng nên giọt này ẩn đi.
const SIZE = 30;
const LOOSE = { omega: 30, zeta: 0.8 };
const STUCK = { omega: 20, zeta: 0.62 };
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
	let frame = 0;
	let last = 0;

	const find = (element) => {
		if (!(element instanceof Element) || element.closest('.hero, .finale, .bar, dialog')) return undefined;
		return element.closest('a, button');
	};
	const goal = () => {
		if (held?.classList.contains('frame')) return { x: at.x, y: at.y, w: 124, h: 124, r: 62 };
		if (!held) return { x: at.x, y: at.y, w: SIZE, h: SIZE, r: SIZE / 2 };
		const box = held.getBoundingClientRect();
		const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
		const spare = held.classList.contains('pill') ? 10 : 18;
		const height = box.height + (spare === 10 ? 10 : 0);
		// Hơi nhích theo con trỏ, như bị hút.
		return { x: x + (at.x - x) * 0.08, y: y + (at.y - y) * 0.08, w: box.width + spare, h: height, r: Math.min(height / 2, 30) };
	};
	function step(now) {
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		const to = goal();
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
		frame = moving > 0.4 ? requestAnimationFrame(step) : 0;
		if (!frame) last = 0;
	}
	const wake = () => {
		if (!frame && at) frame = requestAnimationFrame(step);
	};
	const look = () => {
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
	document.documentElement.addEventListener('pointerleave', () => bead.classList.remove('shown'));
	addEventListener('pointerdown', () => bead.classList.add('pressed'));
	for (const type of ['pointerup', 'pointercancel', 'dragend']) addEventListener(type, () => bead.classList.remove('pressed'));
}
