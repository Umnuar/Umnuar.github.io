import { calm, density, isDark, onTheme, opaque, t } from './theme.js';
import { BRANCH, drawBranch } from './branch.js';

// Trang trí theo mùa, tính theo tháng ở Việt Nam. Vật trang trí cùng chất kính trắng đen với chữ:
// xuân có hoa và cánh đào, hạ có giọt mưa, thu có lá bàng, đông có tuyết.
const KEY = 'umnuar-season';
const ORDER = ['xuan', 'ha', 'thu', 'dong'];
const NAMES = { xuan: ['mùa xuân', 'spring'], ha: ['mùa hạ', 'summer'], thu: ['mùa thu', 'autumn'], dong: ['mùa đông', 'winter'] };
// fall: px mỗi giây; sway: đưa ngang; spin: xoay; tumble: lật nghiêng.
const LOOKS = {
	xuan: { shapes: ['petal', 'petal', 'blossom', 'petal'], back: 16, front: 3, fall: [20, 38], wind: -16, sway: 26, spin: 24, tumble: 0.6 },
	ha: { shapes: ['drop'], back: 0, front: 22, fall: [0, 0] },
	thu: { shapes: ['leaf'], back: 13, front: 3, fall: [28, 50], wind: -10, sway: 54, spin: 34, tumble: 0.6 },
	dong: { shapes: ['flake', 'dot', 'star', 'dot'], back: 22, front: 3, fall: [18, 36], wind: 6, sway: 14, spin: 16, tumble: 0.45 }
};

const month = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', month: 'numeric' }).format(new Date()));
const byMonth = ORDER[Math.floor(((month + 10) % 12) / 3)]; // tháng 2 đến 4 là xuân
const asked = new URLSearchParams(location.search).get('mua'); // ?mua=thu để xem thử
let season = ORDER.includes(asked) ? asked : byMonth;
let off = false;
try {
	off = !asked && localStorage.getItem(KEY) === 'off';
} catch {}
const listeners = [];
export const onSeason = (listener) => listeners.push(listener);
export const seasonName = () => (off ? '' : t(...NAMES[season]));
const announce = () => {
	for (const listener of listeners) listener();
};
export function nextSeason() {
	if (!off) season = ORDER[(ORDER.indexOf(season) + 1) % 4];
	off = false;
	announce();
	return seasonName();
}
export function toggleSeason() {
	off = !off;
	try {
		if (off) localStorage.setItem(KEY, 'off');
		else localStorage.removeItem(KEY);
	} catch {}
	announce();
	return !off;
}

const around = (count, shape) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i})">${shape}</g>`).join('');
const PETAL = 'M0 -3C-19 -13 -20 -38 -6 -46L0 -40L6 -46C20 -38 19 -13 0 -3Z';
const LEAF = 'M0 47C-3 38 -5 32 -11 22C-31 -2 -29 -33 0 -47C29 -33 31 -2 11 22C5 32 3 38 0 47Z';
const line = (d, width = 5) => `<path d="${d}" stroke="var(--deep)" stroke-width="${width}" /><path d="${d}" stroke="#fff" stroke-width="${width * 0.28}" transform="translate(-0.7 -0.7)" opacity="0.9" />`;
const pane = (d) => `<path d="${d}" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.4" /><path d="${d}" stroke="#fff" stroke-width="1.8" transform="translate(-0.4 0.4) scale(0.93)" opacity="0.75" />`;
const ART = {
	petal: `<g transform="translate(0 45) scale(1.9)">${pane(PETAL)}</g>`,
	blossom: around(5, pane(PETAL)) + around(9, '<path d="M0 0V-14" stroke="#fff" stroke-width="1.2" /><circle cy="-15" r="2" fill="#fff" />'),
	leaf: pane(LEAF) + '<path d="M0 45V-38M0 20C-6 14 -13 11 -18 8M0 20C6 14 13 11 18 8M0 4C-8 -3 -16 -6 -22 -9M0 4C8 -3 16 -6 22 -9M0 -14C-6 -20 -12 -24 -17 -26M0 -14C6 -20 12 -24 17 -26" stroke="#fff" stroke-width="1.3" opacity="0.8" />',
	bud: '<circle r="20" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-9 -8A13 13 0 0 1 3 -13" stroke="#fff" stroke-width="3" />',
	flake: around(6, line('M0 0V-45M-11 -29L0 -19L11 -29M-9 -42L0 -33L9 -42')),
	star: around(6, line('M0 -10V-44M-8 -36L0 -28L8 -36') + line('M-6 -11L6 -11', 4)),
	dot: '<circle r="30" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="2" /><circle cx="-9" cy="-10" r="7" fill="#fff" opacity="0.9" />',
	drop: '<circle r="46" fill="url(#ID-drop)" /><circle r="45" stroke="var(--deep)" stroke-width="1.6" opacity="0.55" /><path d="M-33 -13A36 36 0 0 1 -9 -34" stroke="#fff" stroke-width="7" /><path d="M10 38A40 40 0 0 0 37 13" stroke="#fff" stroke-width="3.5" opacity="0.85" />'
};
const GRADIENTS = `<linearGradient id="ID-body" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="var(--deep)" stop-opacity="0.85" /><stop offset="0.5" stop-color="var(--deep)" stop-opacity="0.3" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.7" /></linearGradient>
	<radialGradient id="ID-drop" cx="0.56" cy="0.6" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.5" /><stop offset="0.55" stop-color="var(--deep)" stop-opacity="0.08" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.6" /></radialGradient>
	<linearGradient id="ID-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--deep)" stop-opacity="0.55" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.95" /></linearGradient>
	<linearGradient id="ID-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" /><stop offset="0.55" stop-color="#f4f4f4" /><stop offset="1" stop-color="#c2c2c2" /></linearGradient>`;

const pick = (from, to) => from + Math.random() * (to - from);
let hosts = 0;

// share: phần nhỏ của số vật ở đầu trang; perch: thứ mà vật rơi có thể đậu lên;
// branched(): có cành cây, gọi mỗi khi bản chép của nó (dành cho thấu kính) đổi. Trả về hàm lấy bản chép đó.
export function decorate(host, { share = 1, perch = null, branched = null } = {}) {
	if (opaque.matches) return () => null;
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
	let copy = null;
	let copies = 0;
	// Thấu kính chỉ biết độ đậm của mực, nên cành cây được chép thành ảnh rồi đổi màu ra độ đậm.
	async function copyBranch() {
		const turn = ++copies;
		const svg = branch.firstElementChild;
		if (!svg || !branch.offsetWidth) {
			copy = null;
			return branched();
		}
		const deep = isDark() ? '#c4c4c4' : '#262626';
		const image = new Image();
		const [width, height] = [Math.round(branch.offsetWidth * density), Math.round(branch.offsetHeight * density)];
		image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${BRANCH.width} ${BRANCH.height}" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>${GRADIENTS.replaceAll('ID', id)}</defs>${svg.innerHTML}</svg>`.replaceAll('var(--deep)', deep))}`;
		try {
			await image.decode();
		} catch {
			return;
		}
		if (turn !== copies) return;
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		context.fillStyle = isDark() ? '#000' : '#fff';
		context.fillRect(0, 0, width, height);
		context.drawImage(image, 0, 0, width, height);
		const pixels = context.getImageData(0, 0, width, height);
		const { data } = pixels;
		for (let i = 0; i < data.length; i += 4) {
			data[i + 3] = isDark() ? data[i] : 255 - data[i];
			data[i] = data[i + 1] = data[i + 2] = 0;
		}
		context.putImageData(pixels, 0, 0);
		copy = { canvas, x: branch.offsetLeft, y: branch.offsetTop, width: branch.offsetWidth, height: branch.offsetHeight };
		branched();
	}
	function measure() {
		size = { width: host.clientWidth, height: host.clientHeight };
		const area = host.getBoundingClientRect();
		quiet = [...host.querySelectorAll('.lead, .topline > *, .lost, h2, li')].map((element) => {
			const box = element.getBoundingClientRect();
			return [box.left - area.left, box.top - area.top, box.right - area.left, box.bottom - area.top];
		});
	}
	const calmNear = ({ x, y }) => {
		let gap = 60;
		for (const [left, top, right, bottom] of quiet) gap = Math.min(gap, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)));
		const least = innerWidth < 760 ? 0.06 : 0.22;
		return least + (1 - least) * (gap / 60);
	};

	const place = (item, first) => {
		const { width, height } = size;
		item.x = pick(-0.05, 1) * width;
		item.y = first ? pick(-0.1, 1) * height : -item.size * 1.5 - pick(0, height * 0.15);
		item.resting = 0;
		item.fade = first ? 1 : 0;
		item.push = { x: 0, y: 0 };
		if (look !== LOOKS.ha) return;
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
			branch.innerHTML = off ? '' : `<svg viewBox="0 0 ${BRANCH.width} ${BRANCH.height}" fill="none" stroke-linecap="round" stroke-linejoin="round">${drawBranch(season, ART).replaceAll('ID', id)}</svg>`;
			copyBranch();
		}
		if (off) return;
		const small = innerWidth < 760;
		layers.forEach((layer, depth) => {
			const count = Math.round((depth ? look.front : look.back) * share * (small ? 0.62 : 1));
			for (let i = 0; i < count; i++) {
				const shape = look.shapes[i % look.shapes.length];
				const far = !depth && i % 2 === 1; // một nửa lớp sau ở xa hơn: nhỏ, mờ và chậm
				let width = depth ? pick(74, 116) : far ? pick(20, 30) : pick(36, 58);
				if (shape === 'dot') width *= 0.42;
				if (shape === 'drop') width = pick(13, 30) * (i % 5 === 0 ? 1.8 : 1);
				if (small) width *= 0.8;
				const element = document.createElement('div');
				element.innerHTML = `<svg viewBox="-50 -50 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round">${ART[shape].replaceAll('ID', id)}</svg>`;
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
			if (look === LOOKS.ha) pose = `scale(${1 - Math.min(0.14, item.speed / 900)}, ${1 + Math.min(0.5, item.speed / 260)})`;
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
		item.x += (look.wind + look.sway * Math.cos(item.phase)) * item.pace * dt + item.push.x * dt;
		item.y += item.fall * item.pace * (0.8 + 0.3 * Math.sin(item.phase * 2)) * dt + item.push.y * dt;
		const foot = item.size * 0.18;
		if (ledge && item.perches && before + foot < ledge.top && item.y + foot >= ledge.top && item.x > ledge.left && item.x < ledge.right) {
			item.y = ledge.top - foot;
			item.landed = pick(4, 7);
		}
	}
	function step(now) {
		frame = 0;
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		let ledge = null;
		if (perch && scrollY < 3) {
			const [box, area] = [perch.getBoundingClientRect(), host.getBoundingClientRect()];
			ledge = { top: box.top - area.top, left: box.left - area.left + 22, right: box.right - area.left - 22 };
		}
		for (const item of items) {
			item.phase += item.rate * dt;
			if (!item.landed) item.fade = Math.min(1, item.fade + dt * 1.4);
			(look === LOOKS.ha ? rain : drift)(item, dt, ledge);
			const slow = Math.exp(-dt * 1.8);
			item.push.x *= slow;
			item.push.y *= slow;
			if (item.y > size.height + item.size) place(item);
			if (item.x > size.width + item.size) item.x = -item.size;
			if (item.x < -item.size * 1.5) item.x = size.width + item.size;
		}
		draw();
		wake();
	}
	// Chỉ chạy khi đang nhìn thấy. Bật giảm chuyển động thì vật trang trí đứng yên.
	function wake() {
		if (calm.matches) {
			for (const item of items) item.fade = 1;
			return draw();
		}
		if (!frame && seen && items.length && !document.hidden) frame = requestAnimationFrame(step);
	}
	function sleep() {
		cancelAnimationFrame(frame);
		frame = last = 0;
	}
	// Con trỏ lướt qua tạo gió đẩy những thứ ở gần.
	host.addEventListener(
		'pointermove',
		(event) => {
			if (event.pointerType !== 'mouse' || calm.matches) return;
			const area = host.getBoundingClientRect();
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
	document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
	calm.addEventListener('change', wake);
	new ResizeObserver(() => {
		const next = { width: host.clientWidth, height: host.clientHeight };
		const [kx, ky] = [next.width / (size.width || next.width), next.height / (size.height || next.height)];
		measure();
		for (const item of items) {
			item.x *= kx;
			item.y *= ky;
		}
		if (items.length) draw();
		if (branched && look) copyBranch();
	}).observe(host);
	new IntersectionObserver(([entry]) => {
		seen = entry.isIntersecting;
		if (!seen) return sleep();
		measure();
		if (!look) {
			const defs = document.createElement('div');
			defs.className = 'sprite';
			defs.innerHTML = `<svg><defs>${GRADIENTS.replaceAll('ID', id)}</defs></svg>`;
			layers[0].before(defs);
			if (branched) layers[0].before(branch);
			fill();
		} else wake();
	}).observe(host);
	onSeason(() => look && fill());
	if (branched) onTheme(() => look && copyBranch());
	return () => copy;
}
