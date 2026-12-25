import { calm, flat, onLanguage, onTheme, opaque, t } from './theme.js';
import { make } from './art.js';
import { gradientsFor } from './colors.js';
import { BRANCH, drawBranch } from './branch.js';
import { FEAST_KEYS, feast, feastName, feastText, month, nextDate, readDay } from './calendar.js';
import { createFireworks } from './fireworks.js';
import { inkCopy } from './ink.js';
import { LOOKS } from './looks.js';
import { createPile } from './pile.js';
import { PIECES } from './pieces.js';
import { drawMoon, onSky, sky } from './sky.js';
import { onShake, tilt } from './tilt.js';

// Trang trí theo mùa và theo ngày lễ ở Việt Nam, chất kính có màu, nổi trên trang trắng đen. Mỗi kiểu được tả trong looks.js.
const KEY = 'umnuar-season';
const NAMES = { xuan: ['mùa xuân', 'spring'], ha: ['mùa hạ', 'summer'], thu: ['mùa thu', 'autumn'], dong: ['mùa đông', 'winter'] };
const ORDER = Object.keys(NAMES);
const nameOf = (key) => (NAMES[key] ? t(...NAMES[key]) : feastName(key));
const wanted = new URLSearchParams(location.search).get('mua'); // ?mua=tet để xem thử
const asked = Object.hasOwn(LOOKS, wanted ?? '') ? wanted : null;
const natural = () => feast?.key ?? ORDER[Math.floor(((month + 10) % 12) / 3)]; // tháng 2 đến 4 là xuân
let season = asked ?? natural();
let chosen = Boolean(asked); // người xem tự chọn thì qua ngày mới cũng giữ nguyên
let off = false;
try {
	off = !asked && localStorage.getItem(KEY) === 'off';
} catch {}
const listeners = [];
export const onSeason = (listener) => listeners.push(listener);
export const seasonName = () => {
	if (off) return '';
	return feast?.key === season ? feastText() : nameOf(season);
};
const announce = () => {
	for (const listener of listeners) listener();
};
function show(key) {
	season = key;
	chosen = true;
	off = false;
	announce();
}
export function nextSeason() {
	show(off && NAMES[season] ? season : ORDER[(ORDER.indexOf(season) + 1) % ORDER.length]);
	return nameOf(season);
}
// Xem thử lần lượt các ngày lễ, bắt đầu từ lễ sắp tới.
let coming = null;
export function nextFeast() {
	coming ??= FEAST_KEYS.map((key) => ({ key, ...nextDate(key) })).sort((a, b) => a.left - b.left);
	const { key, text } = coming[(coming.findIndex((one) => one.key === season) + 1) % coming.length];
	show(key);
	return `${nameOf(key)}, ${text}`;
}
// Qua nửa đêm thì trang trí đổi theo ngày mới. Trả về true nếu vừa sang năm mới.
export function newDay() {
	const eve = feast?.key === 'nammoi' && feast.left === 1;
	if (!readDay()) return false;
	if (!chosen && season !== natural()) season = natural();
	announce();
	return eve;
}
export const seasonNow = () => (off ? null : season);
export function showSeason(key) {
	season = key;
	announce();
}
// Loạt pháo hoa mừng năm mới.
let volley = () => {};
export const celebrate = () => volley();
export function toggleSeason() {
	off = !off;
	try {
		if (off) localStorage.setItem(KEY, 'off');
		else localStorage.removeItem(KEY);
	} catch {}
	announce();
	return !off;
}

const pick = (from, to) => from + Math.random() * (to - from);
let hosts = 0;

// heavens: có trăng và pháo hoa; share: phần nhỏ của số vật ở đầu trang; perch: thứ mà vật rơi có thể đậu lên;
// poke(side): gọi khi cái tên bị chạm;
// branched(): có cành cây, gọi mỗi khi bản chép của nó và của trăng (dành cho thấu kính) đổi. Trả về hàm lấy các bản chép đó.
export function decorate(host, { share = 1, perch = null, branched = null, heavens = true, poke = null } = {}) {
	if (opaque.matches) return () => [];
	const id = `season-${hosts++}`;
	const layers = ['back', 'front'].map((name) => {
		const layer = document.createElement('div');
		layer.className = `season ${name}`;
		layer.setAttribute('aria-hidden', 'true');
		host.append(layer);
		return layer;
	});
	let items = [];
	let size = { width: 0, height: 0 };
	let frame = 0;
	let last = 0;
	let seen = false;
	let look = null;
	let quiet = []; // chỗ có chữ nhỏ: vật bay ngang qua thì nhạt đi cho dễ đọc
	const branch = document.createElement('div');
	branch.className = 'branch';
	const moon = document.createElement('div');
	moon.className = 'luna';
	const canvas = document.createElement('canvas');
	canvas.className = 'fireworks';
	canvas.setAttribute('aria-hidden', 'true');
	let rockets = null;
	const copies = { branch: null, moon: null };
	let round = 0;
	async function copyForLens() {
		const turn = ++round;
		const [ofBranch, ofMoon] = await Promise.all([branch, moon].map((element) => inkCopy(element)));
		if (turn !== round) return;
		Object.assign(copies, { branch: ofBranch, moon: ofMoon });
		branched();
	}
	// Trăng đi ngang bầu trời theo giờ, mọc bên trái và lặn bên phải. Rằm tháng tám thì lúc nào cũng có trăng tròn.
	function placeMoon() {
		const full = Boolean(look.moon);
		const shown = !off && (sky.night || full);
		if (!shown) moon.replaceChildren();
		else {
			const along = (sky.night ? sky.along : 0.3) * (look.piece ? 0.5 : 1); // không đi vào chỗ của hình lớn
			const small = innerWidth < 760 && !flat.matches;
			const width = Math.min(innerWidth * (small ? 0.19 : 0.11), innerHeight * 0.22, 140) * (full ? 1.5 : 1);
			moon.style.width = `${width}px`;
			moon.style.left = `${(small ? 0.08 + along * 0.62 : 0.06 + along * 0.78) * size.width}px`;
			moon.style.top = `${(flat.matches ? 52 : 76) + (1 - Math.sin(Math.PI * along)) * size.height * 0.1}px`;
			moon.innerHTML = `<svg viewBox="-46.4 -46.4 92.8 92.8" fill="none">${drawMoon(full).replaceAll('ID', id)}</svg>`;
		}
	}
	// Pháo hoa chỉ có ở phần đầu trang.
	function light() {
		rockets?.clear();
		rockets = !off && look.fireworks ? createFireworks(canvas, calmNear, look.fireworks) : null;
		canvas.hidden = !rockets;
		rockets?.resize(size);
		volley = () => !calm.matches && rockets?.volley();
	}
	// Gradient dùng chung cho mọi hình ở đây, thêm dần theo màu nào được dùng tới.
	const defs = document.createElement('div');
	defs.className = 'sprite';
	defs.innerHTML = '<svg><defs></defs></svg>';
	const known = new Set();
	function own(markup) {
		const mine = markup.replaceAll('ID', id);
		defs.querySelector('defs').insertAdjacentHTML('beforeend', gradientsFor(mine, known));
		return mine;
	}
	function measure() {
		size = { width: host.clientWidth, height: host.clientHeight };
		rockets?.resize(size);
		const area = host.getBoundingClientRect();
		const box = document.querySelector('.bar')?.getBoundingClientRect();
		pile.resize(size, box && { left: box.left - area.left, right: box.right - area.left });
		quiet = [...host.querySelectorAll('.lead, .actions, .daily, .topline > *, .lost, h2, .offer, li')].map((element) => {
			const box = element.getBoundingClientRect();
			return [box.left - area.left, box.top - area.top, box.right - area.left, box.bottom - area.top];
		});
	}
	const calmNear = ({ x, y }) => {
		if (host.classList.contains('counting')) return 1;
		let gap = 60;
		for (const [left, top, right, bottom] of quiet) gap = Math.min(gap, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)));
		const least = innerWidth < 760 ? 0.06 : 0.22;
		return least + (1 - least) * (gap / 60);
	};

	const pile = createPile(host, calmNear, Boolean(perch));
	const place = (item, first) => {
		const { width, height } = size;
		item.x = pick(-0.05, 1) * width;
		item.y = first ? pick(-0.1, 1) * height : -item.size * 1.5 - pick(0, height * 0.15);
		item.resting = 0;
		item.fade = first ? 1 : 0;
		item.push = { x: 0, y: 0 };
		if (look.upright) item.turn = pick(-9, 9);
		if (!look.rain) return;
		item.y = pick(0.02, 0.92) * height;
		item.fade = first ? 1 : 0;
		item.wait = pick(first ? 0.5 : 2, 9);
		item.speed = 0;
	};
	function fill() {
		look = LOOKS[season];
		const old = items;
		for (const { element } of old) {
			element.style.opacity = 0;
			setTimeout(() => element.remove(), 600);
		}
		items = [];
		if (branched) {
			const frame = look.piece ? '-150 -150 300 300' : `0 0 ${BRANCH.width} ${BRANCH.height}`;
			const drawing = off ? '' : look.piece ? PIECES[look.piece]() : look.tree ? drawBranch(look.tree) : '';
			branch.className = `branch ${look.piece ?? ''} ${look.piece ? 'whole' : ''}`;
			branch.innerHTML = drawing && `<svg viewBox="${frame}" fill="none" stroke-linecap="round" stroke-linejoin="round">${own(drawing)}</svg>`;
			if (heavens) {
				light();
				placeMoon();
			}
			copyForLens();
		}
		pile.start(off ? null : look.fine);
		if (off) return;
		const small = innerWidth < 760;
		layers.forEach((layer, depth) => {
			const count = Math.round((depth ? look.front : look.back) * share * (small ? 0.62 : 1));
			for (let i = 0; i < count; i++) {
				const name = look.shapes[i % look.shapes.length];
				const shape = name.split(':')[0];
				const far = !depth && i % 2 === 1; // một nửa lớp sau ở xa hơn: nhỏ, mờ và chậm
				let width = depth ? pick(74, 116) : far ? pick(20, 30) : pick(36, 58);
				if (shape === 'dot') width *= 0.42;
				if (shape === 'drop') width = pick(13, 30) * (i % 5 === 0 ? 1.8 : 1);
				if (small) width *= 0.8;
				const element = document.createElement('div');
				element.innerHTML = `<svg viewBox="-50 -50 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round">${own(make(name))}</svg>`;
				element.style.width = `${width}px`;
				const blur = shape === 'drop' ? 0 : depth ? 2.5 : far ? 0.8 : 0;
				if (blur) element.style.filter = `blur(${blur}px)`;
				layer.append(element);
				const item = { element, size: width, alpha: far ? 0.55 : depth && blur ? 0.7 : 0.95, pace: far ? 0.6 : depth ? 1.5 : 1, fall: pick(...look.fall), phase: pick(0, 6.28), rate: pick(0.5, 1), turn: pick(0, 360), spin: pick(-1, 1), perches: !depth && !far && perch };
				place(item, true);
				item.fade = 0;
				items.push(item);
			}
		});
		draw();
		wake();
	}
	function draw() {
		for (const item of items) {
			const half = item.size / 2;
			let pose = `rotate(${item.turn}deg)`;
			if (look.rain) pose = `scale(${1 - Math.min(0.14, item.speed / 900)}, ${1 + Math.min(0.5, item.speed / 260)})`;
			else {
				const lean = 1 - item.resting; // đậu xuống thì nằm bẹp
				pose = `perspective(500px) rotateX(${look.tumble * 62 * Math.sin(item.phase) * lean + 62 * item.resting}deg) rotateY(${look.tumble * 58 * Math.cos(item.phase * 0.8) * lean}deg) ${pose}`;
			}
			item.element.style.transform = `translate(${item.x - half}px, ${item.y - half}px) ${pose}`;
			item.element.style.opacity = (item.alpha * item.fade * calmNear(item)).toFixed(3);
		}
	}
	function rain(item, dt) {
		item.wait -= dt;
		// Giọt mưa bám một lúc, đủ nặng thì trượt xuống, vừa trượt vừa khựng.
		const goal = item.wait > 0 ? 0 : (90 + item.size * 5) * (0.55 + 0.45 * Math.sin(item.phase * 5));
		item.speed += (goal - item.speed) * Math.min(1, dt * 5);
		item.y += item.speed * dt;
		item.x += Math.sin(item.phase * 3) * item.speed * dt * 0.08 + item.push.x * dt * 0.4;
	}
	function drift(item, dt, ledge) {
		item.turn += item.spin * look.spin * dt * (1 - item.resting);
		const before = item.y;
		if (item.landed) {
			// Đậu trên thanh kính vài giây rồi tan; cuộn trang thì rơi tiếp.
			item.resting = Math.min(1, item.resting + dt * 4);
			item.landed -= dt;
			if (!ledge) item.landed = 0;
			else if (item.landed <= 0.8) item.fade = Math.max(0, item.landed / 0.8);
			if (item.landed <= 0) {
				item.landed = 0;
				if (ledge) place(item);
				else item.resting = 0;
			}
			return;
		}
		// Nghiêng điện thoại thì hoa lá trôi về phía thấp.
		item.x += (look.wind + tilt.x * 90 + look.sway * Math.cos(item.phase)) * item.pace * dt + item.push.x * dt;
		item.y += item.fall * item.pace * (0.8 + 0.3 * Math.sin(item.phase * 2)) * dt + item.push.y * dt;
		const foot = item.size * 0.18;
		if (ledge && item.perches && before + foot < ledge.top && item.y + foot >= ledge.top && item.x > ledge.left && item.x < ledge.right) {
			item.y = ledge.top - foot;
			item.landed = pick(4, 7);
		}
	}
	// Mặt trên của thanh kính, chỉ tính khi đang ở đầu trang.
	function ledgeNow() {
		if (!perch || scrollY >= 3) return null;
		const [box, area] = [perch.getBoundingClientRect(), host.getBoundingClientRect()];
		return { top: box.top - area.top, left: box.left - area.left + 22, right: box.right - area.left - 22 };
	}
	function step(now) {
		frame = 0;
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		const ledge = ledgeNow();
		for (const item of items) {
			item.phase += item.rate * dt;
			if (!item.landed) item.fade = Math.min(1, item.fade + dt * 1.4);
			(look.rain ? rain : drift)(item, dt, ledge);
			const slow = Math.exp(-dt * 1.8);
			item.push.x *= slow;
			item.push.y *= slow;
			if (item.y > size.height + item.size) place(item);
			if (item.y < -item.size * 2 && look.upright) item.y = size.height + item.size;
			if (item.x > size.width + item.size) item.x = -item.size;
			if (item.x < -item.size * 1.5) item.x = size.width + item.size;
		}
		pile.step(dt, ledge);
		draw();
		rockets?.step(dt, feast?.key !== season || !feast.left);
		wake();
	}
	// Chỉ chạy khi đang nhìn thấy. Bật giảm chuyển động thì vật trang trí đứng yên.
	function wake() {
		if (calm.matches) {
			for (const item of items) item.fade = 1;
			rockets?.still();
			pile.still();
			return draw();
		}
		if (!frame && seen && pile.active && !document.hidden) {
			pile.resume();
			frame = requestAnimationFrame(step);
		}
	}
	function sleep() {
		cancelAnimationFrame(frame);
		frame = last = 0;
		pile.pause();
	}
	// Con trỏ lướt qua tạo gió đẩy những thứ ở gần, và gạt những gì đã đọng.
	let trail = null;
	host.addEventListener(
		'pointermove',
		(event) => {
			if (calm.matches || host.classList.contains('counting')) return;
			const area = host.getBoundingClientRect();
			const spot = { x: event.clientX - area.left, y: event.clientY - area.top };
			if (trail) pile.sweep(trail, spot.x, spot.y, event.pointerType === 'mouse' ? 8 : 46);
			trail = spot;
			if (event.pointerType !== 'mouse') return;
			pile.blow(event.clientX - area.left, event.clientY - area.top, event.movementX);
			for (const item of items) {
				const away = Math.hypot(item.x - event.clientX + area.left, item.y - event.clientY + area.top);
				if (away > 170 || item.landed) continue;
				const force = (1 - away / 170) * 5;
				item.push.x = Math.max(-260, Math.min(260, item.push.x + event.movementX * force));
				item.push.y = Math.max(-120, Math.min(160, item.push.y + event.movementY * force * 0.6));
			}
		},
		{ passive: true }
	);
	for (const type of ['pointerleave', 'pointercancel']) host.addEventListener(type, () => (trail = press = null));
	// Chạm hay bấm vào chỗ không phải chữ liên kết hay nút. Dùng pointerup vì gắn click thì iPhone nháy xám cả khung.
	let press = null;
	host.addEventListener('pointerdown', (event) => {
		const area = host.getBoundingClientRect();
		trail = { x: event.clientX - area.left, y: event.clientY - area.top };
		press = event.isPrimary && !event.button ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
	});
	host.addEventListener('pointerup', ({ clientX, clientY, timeStamp, pointerType }) => {
		const still = press && Math.hypot(clientX - press.x, clientY - press.y) < 10 && timeStamp - press.at < 500;
		press = null;
		if (pointerType !== 'mouse') trail = null;
		if (!still || calm.matches || host.classList.contains('counting') || document.elementsFromPoint(clientX, clientY).some((element) => element.closest('a, button, dialog'))) return;
		const area = host.getBoundingClientRect();
		const [x, y] = [clientX - area.left, clientY - area.top];
		const touched = pile.tap(x, y, pointerType === 'mouse' ? 14 : 40, pointerType === 'mouse' ? Math.min(innerWidth * 0.09, 130) : 6);
		if (touched === 'letter') poke?.((x / area.width) * 2 - 1);
		if (touched === 'air') rockets?.fire(x, y);
	});
	onShake(() => frame && pile.jolt());
	document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
	calm.addEventListener('change', wake);
	onTheme(() => {
		pile.paint();
		if (calm.matches && look) pile.still();
	});
	new ResizeObserver(() => {
		const next = { width: host.clientWidth, height: host.clientHeight };
		const [kx, ky] = [next.width / (size.width || next.width), next.height / (size.height || next.height)];
		measure();
		for (const item of items) {
			item.x *= kx;
			item.y *= ky;
		}
		if (items.length) draw();
		if (branched && look) {
			placeMoon();
			copyForLens();
		}
	}).observe(host, { box: 'border-box' }); // tính cả khoảng đệm, vì trên điện thoại chân trang chừa thêm chỗ cho cành cây
	onLanguage(measure);
	new IntersectionObserver(([entry]) => {
		seen = entry.isIntersecting;
		if (!seen) return sleep();
		measure();
		if (!look) {
			layers[0].before(defs, pile.floor, pile.falling);
			if (branched) layers[0].before(...(heavens ? [moon, canvas, branch] : [branch]));
			fill();
		} else wake();
	}).observe(host);
	onSeason(() => look && fill());
	if (branched) {
		onTheme(() => look && copyForLens());
		onSky(() => {
			if (!look) return;
			if (!heavens) return;
			placeMoon();
			copyForLens();
		});
	}
	return () => [copies.moon, copies.branch].filter(Boolean);
}
