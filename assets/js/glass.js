import { byId, calm, density, drawText, isDark, onLanguage, onPage, onShow, onTheme, opaque, root, skipClick, spring } from './theme.js';

const toast = document.createElement('div');
toast.className = 'glass toast';
toast.setAttribute('aria-hidden', 'true');
toast.innerHTML = '<svg class="icon" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="done" pathLength="1" d="m5 12.5 4.5 4.5L19 7.5" /><path class="fail" pathLength="1" d="M12 6v7m0 4.5v.1" /></g></svg><span></span>';
const live = document.createElement('p');
live.className = 'sr';
live.setAttribute('role', 'status');
document.body.append(toast, live);

// Kính khúc xạ: chỉ nhân Chromium áp được bộ lọc SVG lên backdrop-filter.
// Trình duyệt khác giữ lớp kính mờ trong CSS.
const canRefract = /Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#x)');
const SVG = 'http://www.w3.org/2000/svg';

// Khúc xạ theo định luật Snell. Tia sáng rọi thẳng xuống mặt kính vát kiểu squircle;
// t đi từ mép (0) tới hết phần vát (1), trả về quãng lệch tính theo bề rộng phần vát.
const GLASS_INDEX = 1.5;
const GLASS_BASE = 0.35;
function snellShift(t) {
	const x = 1 - Math.max(t, 0.004);
	const height = (1 - x ** 4) ** 0.25;
	const incoming = Math.atan((x / height) ** 3);
	const refracted = Math.asin(Math.sin(incoming) / GLASS_INDEX);
	return (height + GLASS_BASE) * Math.tan(incoming - refracted);
}
const MAX_SHIFT = Math.max(...Array.from({ length: 200 }, (_, i) => snellShift(i / 200)));

// Mỗi điểm ảnh ghi hướng lệch vào kênh đỏ (ngang) và lục (dọc); 128 là đứng yên.
function displacementMap(width, height, bezel) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	const image = context.createImageData(width, height);
	const radius = Math.min(width, height) / 2;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const px = x + 0.5 - width / 2;
			const py = y + 0.5 - height / 2;
			const nx = px - Math.max(-(width / 2 - radius), Math.min(width / 2 - radius, px));
			const ny = py - Math.max(-(height / 2 - radius), Math.min(height / 2 - radius, py));
			const length = Math.hypot(nx, ny) || 1;
			const depth = Math.max(0, (radius - length) / bezel);
			const bend = depth < 1 ? snellShift(depth) / MAX_SHIFT : 0;
			const i = (y * width + x) * 4;
			image.data[i] = 128 - (nx / length) * bend * 127;
			image.data[i + 1] = 128 - (ny / length) * bend * 127;
			image.data[i + 2] = 128;
			image.data[i + 3] = 255;
		}
	}
	context.putImageData(image, 0, 0);
	return canvas.toDataURL();
}

let lenses = 0;
function refract(element) {
	const filter = document.createElementNS(SVG, 'filter');
	const map = document.createElementNS(SVG, 'feImage');
	const displace = document.createElementNS(SVG, 'feDisplacementMap');
	filter.id = `glass-${lenses++}`;
	filter.setAttribute('filterUnits', 'userSpaceOnUse');
	filter.setAttribute('color-interpolation-filters', 'sRGB');
	map.setAttribute('result', 'map');
	map.setAttribute('preserveAspectRatio', 'none');
	displace.setAttribute('in', 'SourceGraphic');
	displace.setAttribute('in2', 'map');
	displace.setAttribute('xChannelSelector', 'R');
	displace.setAttribute('yChannelSelector', 'G');
	filter.append(map, displace);
	byId('glass-filters').append(filter);

	new ResizeObserver(() => {
		const width = element.offsetWidth;
		const height = element.offsetHeight;
		if (!width || !height) return;
		const size = Math.min(width, height);
		for (const node of [filter, map]) {
			node.setAttribute('x', 0);
			node.setAttribute('y', 0);
			node.setAttribute('width', width);
			node.setAttribute('height', height);
		}
		map.setAttribute('href', displacementMap(width, height, size * 0.45));
		displace.setAttribute('scale', size * 0.45 * MAX_SHIFT * 2);
	}).observe(element);
	element.style.setProperty('--refract', `url(#${filter.id})`);
	element.classList.add('refracts');
}

// Thanh kính trong suốt. Màu kính và màu chữ đều do trình duyệt lấy từ nền ngay dưới thanh khi dựng từng khung hình
// (.pane làm mờ, .ink đảo sáng tối, khoét theo nét chữ), nên lướt nhanh cỡ nào cũng không trễ. JavaScript chỉ vẽ khuôn chữ.
const bar = document.querySelector('.bar');
const canInvert = CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)');
const layer = (name) => {
	const element = document.createElement('span');
	element.className = name;
	element.setAttribute('aria-hidden', 'true');
	element.style.position = 'absolute';
	return element;
};
const inkLayer = layer('ink');
bar.prepend(layer('pane'));
bar.append(inkLayer);

// Phần sáng tối này dành cho giọt kính, thông báo, thanh đặc màu ở chế độ tương phản cao, và chữ trên thanh lúc chuyển cảnh.
let groundFrame = 0;
const ground = { over: null, under: null, dark: [false, false], cut: 0, shown: '' }; // thứ nằm dưới mép trên và mép dưới, sáng tối ở nửa trên và nửa dưới, đường ranh cách mép trên thanh bao nhiêu
const isLight = (element) => !element.closest('.terminal') && (Boolean(element.closest('.frame')) || isDark() === Boolean(element.closest('.flip')));
const behindBar = (x, y) => document.elementsFromPoint(x, y).find((element) => !bar.contains(element) && !element.closest('.lens'));
function readGround() {
	groundFrame = 0;
	const { left, top, height } = bar.getBoundingClientRect();
	// Sóng chuyển trang đang chạy ngang qua thanh: xem ở đúng chỗ giọt kính, từng khung hình một.
	const passing = document.querySelector('.page.leaving');
	const x = passing && dropFrame ? left + centre.x : innerWidth / 2;
	if (passing) queueGround();
	const [over, under] = [behindBar(x, top + 1), behindBar(x, top + height - 1)];
	// Đang chuyển trang thì ảnh chụp che hết mọi thứ, giữ như cũ rồi xem lại sau.
	if (!over || !under || over === root || under === root) return void setTimeout(queueGround, 200);
	const dark = [!isLight(over), !isLight(under)];
	let cut = height;
	if (dark[0] !== dark[1]) {
		let low = 1;
		while (cut - low > 0.6) {
			const middle = (low + cut) / 2;
			const element = behindBar(x, top + middle);
			if (element && !isLight(element) === dark[0]) low = middle;
			else cut = middle;
		}
	}
	Object.assign(ground, { over, under });
	setGround(dark, cut, height);
}
function setGround(dark, cut, height) {
	const now = `${dark} ${cut.toFixed(1)}`;
	if (now === ground.shown) return;
	Object.assign(ground, { dark, cut, shown: now });
	bar.dataset.ground = dark[cut > height / 2 ? 0 : 1] ? 'dark' : 'light';
	bar.style.setProperty('--cut', `${cut.toFixed(1)}px`);
	['over', 'under'].forEach((half, index) => {
		bar.style.setProperty(`--ink-${half}`, dark[index] ? '#fff' : '#000');
	});
	if (bar.classList.contains('flowing')) drawDrop();
}
const queueGround = () => {
	if (groundFrame) return;
	groundFrame = requestAnimationFrame(() => {
		readGround();
		followSection();
	});
};

// Con trượt chỉ mục đang xem. Đứng yên nó là lớp màu phẳng; khi chạy hoặc bị kéo nó phồng
// thành giọt kính trong, phóng to và bẻ cong chữ nó lướt qua, rồi trở lại phẳng.
const thumb = bar.querySelector('.thumb');
const drop = bar.querySelector('.drop');
const dropCanvas = drop.querySelector('canvas');
const dropContext = dropCanvas.getContext('2d');
const stops = [...bar.querySelectorAll('a')].map((link) => ({ link, section: null }));
let sections = [];
// Mục nào trỏ tới một phần của chính trang đang mở.
function locate() {
	for (const stop of stops) stop.section = stop.link.hash && stop.link.pathname === location.pathname ? byId(stop.link.hash.slice(1)) : null;
	sections = stops.filter(({ section }) => section);
}
locate();
const glasses = document.getElementsByClassName('glass');
// Nhịp lò xo theo Liquid Glass UI (MIT, github.com/bilalgursen/liquid-glass).
const SLIDE = { omega: 14, zeta: 0.75 };
const FOLLOW = { omega: 40, zeta: 1 };
const SWELL = { omega: 16, zeta: 0.6 };
const centre = { x: 0, v: 0 };
const span = { x: 0, v: 0 };
const swell = { x: 0, v: 0 };
let labels = null; // chữ trên thanh, để giọt kính bẻ cong
let dropFrame = 0;
let dropTime = 0;
let hold = null; // { x, start, moved } khi đang nhấn trên thanh
let chosen = null; // mục vừa bấm; giữ tới khi trang cuộn xong
let ambient = '-45deg';
let current = null;
let marked = bar.querySelector('a[aria-current]'); // mục của trang không có các phần ấy

function captureLabels() {
	const area = bar.getBoundingClientRect();
	const canvas = document.createElement('canvas');
	canvas.width = Math.ceil(area.width * density);
	canvas.height = Math.ceil(area.height * density);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.scale(density, density);
	for (const { link } of stops) {
		drawText(context, link, area);
		link.style.setProperty('--at', `${link.offsetLeft}px`);
	}
	const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
	const ink = new Uint8Array(canvas.width * canvas.height);
	for (let i = 0; i < ink.length; i++) ink[i] = pixels[i * 4 + 3];
	labels = { ink, width: canvas.width, height: canvas.height };
	cutInk(area);
}
// Khuôn chữ của .ink: chữ trên thanh và hình ở nút sáng tối. Vẽ sẵn cả bản có mặt trăng lẫn mặt trời để đổi sáng tối là có ngay.
let cutting = 0;
async function cutInk(area) {
	const turn = ++cutting;
	const sharp = Math.min(devicePixelRatio || 1, 3); // chữ phải nét như chữ thường
	const shown = [...bar.querySelectorAll('.icon')].map((icon) => icon.getBoundingClientRect()).find(({ width }) => width);
	const cuts = await Promise.all(
		['moon', 'sun'].map(async (name) => {
			const canvas = document.createElement('canvas');
			canvas.width = Math.ceil(area.width * sharp);
			canvas.height = Math.ceil(area.height * sharp);
			const context = canvas.getContext('2d');
			context.scale(sharp, sharp);
			for (const { link } of stops) drawText(context, link, area);
			const symbol = byId(`icon-${name}`);
			if (shown && symbol) {
				const image = new Image();
				image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${shown.width * sharp}" height="${shown.height * sharp}" color="#000">${symbol.innerHTML}</svg>`)}`;
				await image.decode().catch(() => {});
				if (image.naturalWidth) context.drawImage(image, shown.left - area.left, shown.top - area.top, shown.width, shown.height);
			}
			const ready = new Image();
			ready.src = canvas.toDataURL();
			await ready.decode().catch(() => {});
			return [name, `url(${ready.src}) 0 0 / ${canvas.width / sharp}px ${canvas.height / sharp}px no-repeat`];
		})
	);
	if (turn !== cutting) return;
	for (const [name, cut] of cuts) bar.style.setProperty(`--with-${name}`, cut);
	bar.classList.toggle('live', canInvert && !opaque.matches);
}
function drawDrop() {
	const open = Math.max(0, Math.min(1, swell.x));
	const wide = span.x * (1 + swell.x * 0.12);
	const tall = 46 * (1 + swell.x * 0.35);
	const middle = bar.offsetHeight / 2;
	drop.style.width = `${wide}px`;
	drop.style.height = `${tall}px`;
	drop.style.transform = `translate(${centre.x - wide / 2}px, ${middle - tall / 2}px)`;
	drop.style.setProperty('--open', open.toFixed(3));
	// Chữ thật nằm dưới giọt kính được khoét đi, chỉ còn bản bị bẻ cong.
	bar.style.setProperty('--from', `${centre.x - wide / 2 + 3}px`);
	bar.style.setProperty('--to', `${centre.x + wide / 2 - 3}px`);

	const width = Math.max(1, Math.round(wide * density));
	const height = Math.max(1, Math.round(tall * density));
	if (dropCanvas.width !== width) dropCanvas.width = width;
	if (dropCanvas.height !== height) dropCanvas.height = height;
	const image = dropContext.createImageData(width, height);
	const { data } = image;
	const { ink, width: inkWidth, height: inkHeight } = labels;
	const read = (x, y) => {
		const left = Math.floor(x);
		const top = Math.floor(y);
		if (left < 0 || top < 0 || left >= inkWidth - 1 || top >= inkHeight - 1) return 0;
		const i = top * inkWidth + left;
		const fx = x - left;
		const upper = ink[i] + (ink[i + 1] - ink[i]) * fx;
		return upper + (ink[i + inkWidth] + (ink[i + inkWidth + 1] - ink[i + inkWidth]) * fx - upper) * (y - top);
	};
	const radius = height / 2;
	const flat = Math.max(0, width / 2 - radius);
	const zoom = 1 / (1 + 0.16 * open);
	const push = radius * 0.42 * open;
	const cx = centre.x * density - 0.5;
	const cy = middle * density - 0.5;
	for (let y = 0, i = 0; y < height; y++) {
		const py = y + 0.5 - radius;
		const [paper, pen] = ground.dark[middle + py / density < ground.cut ? 0 : 1] ? [20, 255] : [245, 0];
		for (let x = 0; x < width; x++, i += 4) {
			const px = x + 0.5 - width / 2;
			const nx = px - Math.max(-flat, Math.min(flat, px));
			const reach = Math.hypot(nx, py) / radius;
			if (reach > 1.05) continue;
			// Giữa kính phóng to, sát viền đẩy ra ngoài và tách màu như thấu kính lớn.
			const bend = (push * Math.min(1, reach) ** 5) / (reach * radius || 1);
			const at = (strength) => read(cx + px * zoom + nx * bend * strength, cy + py * zoom + py * bend * strength);
			const green = at(1);
			const red = open && reach > 0.5 ? at(0.72) : green;
			const blue = open && reach > 0.5 ? at(1.28) : green;
			// Nền trong suốt: độ đặc theo kênh đậm nhất, các kênh kia bù bằng màu nền của thanh.
			const peak = Math.max(red, green, blue);
			const cover = peak * Math.min(1, Math.max(0, ((1 - reach) * radius) / (3 * density)));
			if (!cover) continue;
			const tone = (value) => paper + ((pen - paper) * value) / peak;
			data[i] = tone(red);
			data[i + 1] = tone(green);
			data[i + 2] = tone(blue);
			data[i + 3] = cover;
		}
	}
	dropContext.putImageData(image, 0, 0);
}
const seat = () => ({ x: current.offsetLeft + current.offsetWidth / 2, width: current.offsetWidth });
const nearest = (x) => stops.reduce((best, { link }) => (Math.abs(link.offsetLeft + link.offsetWidth / 2 - x) < Math.abs(best.offsetLeft + best.offsetWidth / 2 - x) ? link : best), stops[0].link);
function moveDrop(now) {
	const dt = dropTime ? Math.min(0.05, (now - dropTime) / 1000) : 1 / 60;
	dropTime = now;
	const goal = seat();
	const pulled = hold?.moved;
	if (pulled) {
		const ends = [stops[0].link, stops.at(-1).link].map((link) => link.offsetLeft + link.offsetWidth / 2);
		goal.x = Math.max(ends[0], Math.min(ends[1], hold.x));
		goal.width = nearest(goal.x).offsetWidth;
	}
	spring(centre, goal.x, pulled ? FOLLOW : SLIDE, dt);
	spring(span, goal.width, SLIDE, dt);
	const travelling = Math.abs(centre.x - goal.x) > goal.width * 0.06;
	spring(swell, hold?.open || pulled || travelling ? 1 : 0, SWELL, dt);
	const resting = !hold && !travelling && Math.abs(centre.x - goal.x) + Math.abs(centre.v) / 20 < 0.3 && Math.abs(span.x - goal.width) < 0.3 && Math.abs(swell.x) + Math.abs(swell.v) / 20 < 0.02;
	if (resting) return stopDrop();
	drawDrop();
	bar.classList.add('flowing');
	dropFrame = requestAnimationFrame(moveDrop);
}
function stopDrop() {
	cancelAnimationFrame(dropFrame);
	dropFrame = dropTime = 0;
	bar.classList.remove('flowing');
}
function startDrop() {
	if (dropFrame || !labels || calm.matches || opaque.matches) return;
	dropFrame = requestAnimationFrame(moveDrop);
}
function placeThumb() {
	const { x, width } = seat();
	bar.style.setProperty('--x', `${x - width / 2}px`);
	bar.style.setProperty('--w', `${width}px`);
	if (dropFrame) {
		// Giọt kính đang chạy từ chỗ cũ tới, con trượt phẳng ẩn đi chờ nó.
		drawDrop();
		bar.classList.add('flowing');
		return;
	}
	Object.assign(centre, { x, v: 0 });
	Object.assign(span, { x: width, v: 0 });
	Object.assign(swell, { x: 0, v: 0 });
}
function select(link) {
	if (link === current) return;
	const first = !current;
	current?.removeAttribute('aria-current');
	current = link;
	current.setAttribute('aria-current', 'true');
	if (!first) startDrop();
	placeThumb();
}
function followSection() {
	const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
	const passed = sections.filter(({ section }) => section.getBoundingClientRect().top <= innerHeight * 0.5);
	// Trang con không có các mục này: theo mục được đánh dấu sẵn trong HTML.
	const seen = sections.length ? ((atEnd ? sections : passed).at(-1)?.link ?? stops[0].link) : marked;
	if (seen === chosen) chosen = null;
	if (!chosen && !hold) select(seen);
	// Khi cuộn, đèn chạy vòng quanh viền kính.
	if (!calm.matches) ambient = `${-45 + (scrollY / innerHeight) * 50}deg`;
	for (const element of glasses) if (!element.classList.contains('lit')) element.style.setProperty('--light', ambient);
}
function refreshBar() {
	if (!current) return;
	stopDrop();
	captureLabels();
	placeThumb();
}
document.fonts.ready.then(() => {
	followSection();
	refreshBar();
});

let chosenTimer = 0;
const release = () => {
	clearTimeout(chosenTimer);
	chosen = null;
	followSection();
};
for (const { link } of stops) {
	link.addEventListener('click', () => {
		chosen = link;
		select(link);
		clearTimeout(chosenTimer);
		chosenTimer = setTimeout(release, 1500);
	});
}
// Trang còn cuộn thì còn giữ. Không dùng scrollend: bấm dồn thì lần cuộn cũ bị ngắt cũng báo xong, giọt kính sẽ chạy lùi.
addEventListener('scroll', () => {
	if (!chosen) return;
	clearTimeout(chosenTimer);
	chosenTimer = setTimeout(release, 250);
}, { passive: true });
// Sang trang khác thì thanh vẫn là thanh này, giọt kính đang chạy cứ chạy tiếp.
onShow((index) => {
	marked = stops[index]?.link ?? marked;
	locate();
	followSection();
	queueGround();
});

// Kéo giọt kính bằng chuột hoặc ngón tay, thả ở đâu thì tới mục đó.
bar.addEventListener('dragstart', (event) => event.preventDefault());
bar.addEventListener('pointerdown', (event) => {
	const link = event.target.closest('a');
	if (!link || event.button || !event.isPrimary) return;
	hold?.end(); // lần nhấn trước không nhận được tín hiệu thả tay
	const local = (at) => at.clientX - bar.getBoundingClientRect().left;
	const start = local(event);
	hold = { x: start, moved: false, open: link === current };
	if (hold.open) startDrop();
	const move = (at) => {
		hold.x = local(at);
		if (Math.abs(hold.x - start) > 5) hold.moved = true;
		if (hold.moved) startDrop();
	};
	const end = (at) => {
		for (const type of ['pointerup', 'pointercancel']) removeEventListener(type, end);
		removeEventListener('pointermove', move);
		const { moved, x } = hold;
		hold = null;
		if (!moved || !at) return;
		skipClick(bar);
		const target = nearest(x);
		if (at.type === 'pointerup' && target !== current) target.click();
	};
	hold.end = end;
	addEventListener('pointermove', move, { passive: true });
	for (const type of ['pointerup', 'pointercancel']) addEventListener(type, end);
});

// Kính sáng lên dưới con trỏ, viền bắt sáng về phía đó.
const shineOn = (element) => {
	const shine = (event) => {
		const box = element.getBoundingClientRect();
		element.style.setProperty('--mx', `${event.clientX - box.left}px`);
		element.style.setProperty('--my', `${event.clientY - box.top}px`);
		const angle = Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2));
		element.style.setProperty('--light', `${(angle * 180) / Math.PI + 90}deg`);
		element.classList.add('lit');
	};
	element.addEventListener('pointermove', shine, { passive: true });
	element.addEventListener('pointerdown', shine, { passive: true });
	for (const type of ['pointerleave', 'pointercancel']) {
		element.addEventListener(type, () => {
			element.classList.remove('lit');
			element.style.setProperty('--light', ambient);
		});
	}
};
for (const type of ['scroll', 'resize', 'load']) addEventListener(type, queueGround, { passive: true });
new ResizeObserver(refreshBar).observe(bar);
onLanguage(refreshBar);
onTheme(() => {
	// Đổi sáng tối thì thứ nằm dưới thanh vẫn vậy, chỉ đổi màu. Tính ngay để ảnh chụp trang mới có chữ đúng màu.
	if (ground.over) setGround([!isLight(ground.over), !isLight(ground.under)], ground.cut, bar.offsetHeight);
	// Chữ không đổi chỗ, khuôn đã có sẵn cho cả hai màu, nên giọt kính đang chạy thì cứ chạy tiếp.
	queueGround();
});
opaque.addEventListener('change', refreshBar);
queueGround();

// Nút kính kéo được như gel: đi theo tay một quãng ngắn, giãn dọc hướng kéo, thả ra thì nảy về.
const PULL = { reach: 16, resistance: 0.55, stretch: 0.14 };
const gel = (pill) => {
	const place = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 } };
	const goal = { x: 0, y: 0 };
	let held = false;
	let frame = 0;
	let last = 0;
	const band = (value) => Math.sign(value) * (1 - 1 / ((Math.abs(value) * PULL.resistance) / PULL.reach + 1)) * PULL.reach;
	const step = (now) => {
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		for (const axis of ['x', 'y']) spring(place[axis], held ? goal[axis] : 0, held ? { omega: 28, zeta: 1 } : { omega: 12.5, zeta: 0.42 }, dt);
		const { x, y } = place;
		const pull = Math.hypot(x.x, y.x);
		if (!held && pull < 0.1 && Math.hypot(x.v, y.v) < 2) {
			frame = last = 0;
			pill.style.transform = '';
			return;
		}
		// Giãn theo từng trục, trục kia thóp lại, để chữ không bị nghiêng.
		const long = (value) => 1 + Math.min(1, Math.abs(value) / PULL.reach) * PULL.stretch;
		pill.style.transform = `translate(${x.x}px, ${y.x}px) scale(${long(x.x) / Math.sqrt(long(y.x))}, ${long(y.x) / Math.sqrt(long(x.x))})`;
		frame = requestAnimationFrame(step);
	};
	pill.addEventListener('dragstart', (event) => event.preventDefault());
	pill.addEventListener('pointerdown', (event) => {
		if (event.button || held || !event.isPrimary || calm.matches) return;
		held = true;
		let far = false;
		const move = (at) => {
			const dx = at.clientX - event.clientX;
			const dy = at.clientY - event.clientY;
			if (Math.hypot(dx, dy) > 10) far = true;
			goal.x = band(dx);
			goal.y = band(dy);
			if (!frame) frame = requestAnimationFrame(step);
		};
		const end = () => {
			held = false;
			goal.x = goal.y = 0;
			removeEventListener('pointermove', move);
			for (const type of ['pointerup', 'pointercancel']) removeEventListener(type, end);
			// Đã kéo thì không tính là bấm.
			if (far) skipClick(pill);
		};
		addEventListener('pointermove', move, { passive: true });
		for (const type of ['pointerup', 'pointercancel']) addEventListener(type, end);
	});
};
const finish = (element) => {
	if (canRefract) refract(element);
	shineOn(element);
	element.style.setProperty('--light', ambient);
};
for (const element of [bar, toast]) finish(element);
onPage((page) => {
	for (const element of page.querySelectorAll('.glass')) if (element !== bar && element !== toast) finish(element);
	page.querySelectorAll('.pill').forEach(gel);
});

// Thông báo bằng kính, nổi lên ngay trên thanh điều hướng.
let toastTimer = 0;
export function showToast(message, done) {
	toast.querySelector('span').textContent = message;
	toast.classList.toggle('failed', !done);
	toast.dataset.ground = bar.dataset.ground;
	// Bấm liên tiếp thì thông báo nảy lại từ đầu.
	toast.classList.remove('shown');
	toast.getBoundingClientRect();
	toast.classList.add('shown');
	live.textContent = message;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => {
		toast.classList.remove('shown');
		live.textContent = '';
	}, 2400);
}
// Chỉ báo cho trình đọc màn hình.
export const say = (message) => (live.textContent = message);
