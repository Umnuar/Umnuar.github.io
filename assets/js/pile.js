import { calm, density, isDark } from './theme.js';
import { make } from './art.js';
import { gradientsFor } from './colors.js';
import { tilt } from './tilt.js';

// Vật li ti rơi rồi đọng lại: để trang mở càng lâu thì chân trang, mặt trên thanh kính và đỉnh chữ càng dày.
// Tuyết và nước là một khối liền, hoa lá và giấy thì nằm chồng lên nhau. Kiểu của từng mùa nằm ở mục fine trong looks.js.
const ahead = Math.min(60, Number(new URLSearchParams(location.search).get('de')) || 0) * 60; // ?de=5: xem trước cảnh đã để trang mở 5 phút
const CELL = 4; // bề rộng mỗi cột đo độ dày, px
const SLOW = 100; // số giây để đọng được khoảng hai phần ba
const pick = (from, to) => from + Math.random() * (to - from);

// Mức đọng trên đỉnh từng chữ của cái tên, từ 0 tới 5; chữ vừa bị chạm rơi hết thì dưới 0. shape: chữ nằm ở đâu, do dress.js đo.
const STEPS = [15, 45, 90, 150, 240];
export const settled = { of: () => 0, shape: null };
const listeners = [];
export const onSettle = (listener) => listeners.push(listener);

const sprites = new Map();
function sprite(name) {
	if (!sprites.has(name)) {
		const one = { image: null };
		sprites.set(name, one);
		const drawing = make(name).replaceAll('ID', 'bit');
		const side = 44 * density;
		const image = new Image();
		image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="-50 -50 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>${gradientsFor(drawing)}</defs>${drawing}</svg>`)}`;
		one.ready = image.decode().then(
			() => {
				const canvas = document.createElement('canvas');
				canvas.width = canvas.height = side;
				canvas.getContext('2d').drawImage(image, 0, 0, side, side);
				one.image = canvas;
			},
			() => {}
		);
	}
	return sprites.get(name);
}

// Một chỗ đọng: chân trang (deep lớn) hoặc mặt trên thanh kính.
function createBed(cap, taper) {
	let width = 0;
	let heights = new Float32Array(2);
	let bits = [];
	let hollow = null; // chỗ khuất sau thanh kính
	const limit = (x) => {
		const wave = 0.78 + 0.16 * Math.sin(x / 97 + 1) + 0.1 * Math.sin(x / 41);
		if (!taper) {
			const beside = hollow ? Math.min(1, Math.max(hollow.left - x, x - hollow.right, 0) / 90) : 1;
			const low = Math.min(cap, 22);
			return (low + (cap - low) * beside * beside * (3 - 2 * beside)) * wave;
		}
		const edge = Math.max(0, Math.min(x, width - x)) / taper;
		return cap * wave * Math.min(1, edge) ** 0.6;
	};
	const at = (x) => heights[Math.max(0, Math.min(heights.length - 1, Math.round(x / CELL)))];
	// Đổ thêm một ụn nhỏ quanh x; chỗ nào gần đầy thì thêm ít dần. Trả về false nếu đã đầy.
	function add(x, area, spread) {
		const room = 1 - at(x) / Math.max(1, limit(x));
		if (room <= 0.04) return false;
		const reach = Math.ceil((spread * 2) / CELL);
		const middle = Math.round(x / CELL);
		const peak = (area * room) / (spread * 1.77);
		for (let i = Math.max(0, middle - reach); i <= Math.min(heights.length - 1, middle + reach); i++) {
			const away = ((i - middle) * CELL) / spread;
			heights[i] = Math.min(limit(i * CELL), heights[i] + peak * Math.exp(-away * away));
		}
		return true;
	}
	return {
		at,
		add,
		get width() {
			return width;
		},
		get bits() {
			return bits;
		},
		get empty() {
			return !bits.length && !heights.some((height) => height > 0.4);
		},
		resize(next) {
			if (next === width) return;
			const old = heights;
			const scale = width ? next / width : 1;
			heights = new Float32Array(Math.max(2, Math.ceil(next / CELL) + 1));
			if (width) for (let i = 0; i < heights.length; i++) heights[i] = old[Math.min(old.length - 1, Math.round((i / (heights.length - 1)) * (old.length - 1)))];
			for (const bit of bits) bit.x *= scale;
			width = next;
		},
		// Sau thanh kính thì thấp hơn, để chữ trên thanh luôn dễ đọc.
		dip(next) {
			if (hollow?.left === next.left && hollow.right === next.right) return;
			hollow = next;
			for (let i = 0; i < heights.length; i++) heights[i] = Math.min(heights[i], limit(i * CELL));
			bits = bits.filter((bit) => bit.y <= limit(bit.x));
		},
		// Chỗ dốc thì lở bớt sang bên.
		smooth() {
			for (let i = 1; i < heights.length; i++) {
				const gap = heights[i] - heights[i - 1];
				if (Math.abs(gap) < 1.6) continue;
				heights[i] -= gap * 0.2;
				heights[i - 1] += gap * 0.2;
			}
		},
		// Xúc bớt quanh x. Trả về phần tuyết đã lấy đi (px²) và những món rời ra.
		dig(x, radius, share) {
			let area = 0;
			for (let i = Math.max(0, Math.ceil((x - radius) / CELL)); i <= Math.min(heights.length - 1, (x + radius) / CELL); i++) {
				const cut = heights[i] * share * (1 - ((i * CELL - x) / radius) ** 2);
				heights[i] -= cut;
				area += cut * CELL;
			}
			const loose = [];
			bits = bits.filter((bit) => {
				const away = (bit.x - x) / radius;
				if (Math.random() > share * 1.4 * (1 - away * away)) return true;
				loose.push(bit);
				return false;
			});
			return { area, loose };
		},
		clear() {
			heights.fill(0);
			bits = [];
		},
		heights: () => heights
	};
}

// host: phần trang chứa; calmNear(point): độ đậm ở gần chữ; main: phần đầu trang, có thanh kính và cái tên.
export function createPile(host, calmNear, main) {
	const falling = document.createElement('canvas');
	const floor = document.createElement('canvas');
	for (const canvas of [falling, floor]) {
		canvas.className = `heap ${canvas === floor ? 'floor' : ''}`;
		canvas.setAttribute('aria-hidden', 'true');
	}
	const context = falling.getContext('2d');
	const ground = floor.getContext('2d');
	const small = innerWidth < 760;
	const cap = { snow: small ? 40 : 54, water: small ? 22 : 30, bits: small ? 30 : 38 };
	let bed = createBed(cap.snow);
	let shelf = null; // mặt trên thanh kính
	let ledge = null;
	let under = null;
	let size = { width: 0, height: 0 };
	let fine = null;
	let grains = [];
	let rings = []; // gợn nước
	let water = 0;
	let time = 0;
	let left = 0; // lúc rời đi, để khi quay lại thì đọng thêm cho đúng
	let stale = true;
	let drawn = 0;
	let dark = false;
	let lively = 0; // vừa có người nghịch thì vẽ lại chân trang ở mọi khung hình
	let cleared = []; // từng chữ của cái tên bị chạm rơi lúc nào
	let levels = '';
	if (main) {
		settled.of = (letter) => {
			const level = STEPS.filter((step) => time - (cleared[letter] ?? 0) >= step).length;
			return cleared[letter] !== undefined && !level ? -1.5 : level;
		};
	}
	const depth = () => cap[fine.pile] + 16; // chiều cao tấm vẽ chân trang
	const flat = () => fine.pile !== 'bits';

	function grain(first) {
		const near = Math.random();
		const one = { x: pick(-0.04, 1.04) * size.width, y: first ? pick(-0.1, 1) * size.height : -pick(8, size.height * 0.12), near, phase: pick(0, 6.28), rate: pick(0.5, 1.3), turn: pick(0, 6.28), spin: pick(-1, 1), push: 0, fade: 1, dying: 0 };
		if (fine.pile === 'snow') {
			// Đa số là hạt nhỏ, thỉnh thoảng một bông có hình.
			one.name = Math.random() < 0.09 ? fine.shapes[0] : null;
			one.size = one.name ? pick(8, 14) : 0.7 + near ** 2 * 2.3;
			one.speed = (one.name ? 30 : 20 + near * 34) * pick(0.85, 1.15);
		} else if (fine.pile === 'water') {
			one.size = 6 + near * 9;
			one.speed = 330 + near * 240;
		} else {
			one.name = fine.shapes[Math.floor(Math.random() * fine.shapes.length)];
			one.size = pick(...fine.size) * (small ? 0.85 : 1);
			one.speed = pick(...fine.fall);
		}
		one.vy = one.speed;
		return one;
	}
	const count = () => Math.round(fine.count * (small ? 0.55 : Math.min(1.3, size.width / 1280)) * (main ? 1 : 0.7));
	// Mỗi giây có chừng này hạt chạm đất.
	const rate = () => {
		const speed = fine.pile === 'snow' ? 38 : fine.pile === 'water' ? 450 : (fine.fall[0] + fine.fall[1]) / 2;
		return (grains.length * speed) / (size.height * 1.1);
	};

	// Đặt một hạt xuống chỗ đọng. Trả về false nếu chỗ đó đã đầy.
	function lay(place, one, x) {
		if (fine.pile === 'snow') {
			const thick = place === bed ? cap.snow : 12;
			return place.add(x, one.mass ?? ((place.width * thick) / (rate() * (place === bed ? 1 : place.width / size.width) * SLOW)) * (0.4 + one.near * 1.2), place === bed ? pick(9, 20) : 7);
		}
		// Trên thanh kính chỉ để thưa cho khỏi rối.
		if (place === shelf && place.bits.length > place.width / 11) return false;
		const y = place.at(x);
		if (!place.add(x, one.size * one.size * 0.3, one.size * 0.6)) return false;
		place.bits.push({ name: one.name, size: one.size, x, y: y + one.size * 0.12, turn: one.turn, squash: pick(0.42, 0.8), lean: pick(-0.35, 0.35) });
		stale = true;
		return true;
	}
	// Đọng ngay phần của chừng ấy giây, không cần chờ rơi.
	function skip(seconds) {
		if (!fine || !size.width || seconds <= 0) return;
		time += seconds;
		if (fine.pile !== 'water') {
			const many = Math.min(4000, Math.round(rate() * seconds));
			for (let i = 0; i < many; i++) {
				const one = grain(false);
				lay(bed, one, Math.random() * size.width);
				if (shelf && Math.random() < shelf.width / size.width) lay(shelf, one, Math.random() * shelf.width);
			}
			for (let i = 0; i < 12; i++) bed.smooth();
		}
		stale = true;
		rise();
	}
	function rise() {
		if (fine.pile === 'water') water = cap.water * (1 - Math.exp(-time / SLOW));
		if (!main) return;
		const next = Array.from({ length: 8 }, (_, i) => settled.of(i)).join();
		if (next === levels) return;
		levels = next;
		for (const listener of listeners) listener();
	}

	function pose(target, one, x, y, squash, lean = 0) {
		const image = sprite(one.name).image;
		if (!image) return;
		target.save();
		target.translate(x, y);
		target.rotate(lean);
		target.scale(1, squash);
		target.rotate(one.turn);
		target.drawImage(image, -one.size / 2, -one.size / 2, one.size, one.size);
		target.restore();
	}
	// Viền trên của khối tuyết.
	function outline(target, place, base, offset = 0) {
		const heights = place.heights();
		target.beginPath();
		target.moveTo(offset, base);
		for (let i = 0; i < heights.length - 1; i++) {
			const x = i * CELL;
			target.quadraticCurveTo(offset + x, base - heights[i], offset + x + CELL / 2, base - (heights[i] + heights[i + 1]) / 2);
		}
		target.lineTo(offset + place.width, base - heights.at(-1));
		target.lineTo(offset + place.width, base);
	}
	function heap(target, place, base, offset, tall) {
		if (place.empty) return;
		if (fine.pile === 'snow') {
			outline(target, place, base, offset);
			const shade = target.createLinearGradient(0, base - tall, 0, base);
			for (const [stop, color] of dark ? [[0, '#ffffff'], [0.5, '#e3f1ff'], [1, '#a9cdf2']] : [[0, '#f4faff'], [0.45, '#d5e9fb'], [1, '#9cc6ee']]) shade.addColorStop(stop, color);
			target.fillStyle = shade;
			target.fill();
			target.strokeStyle = dark ? 'rgb(255 255 255 / 0.9)' : 'rgb(120 176 228 / 0.75)';
			target.lineWidth = 1;
			target.stroke();
		} else for (const bit of place.bits) pose(target, bit, offset + bit.x, base - bit.y, bit.squash, bit.lean);
	}
	function drawFloor() {
		const tall = depth();
		ground.clearRect(0, 0, size.width, tall);
		if (fine.pile === 'water') {
			const top = tall - water;
			const surface = (x) => top + Math.min(water, 2.4) * (Math.sin(x / 63 + time * 1.1) + 0.6 * Math.sin(x / 29 - time * 1.7));
			ground.beginPath();
			ground.moveTo(0, tall);
			for (let x = 0; x <= size.width + 8; x += 8) ground.lineTo(x, surface(x));
			ground.lineTo(size.width + 8, tall);
			const shade = ground.createLinearGradient(0, top - 4, 0, tall);
			shade.addColorStop(0, dark ? 'rgb(120 200 255 / 0.5)' : 'rgb(120 200 255 / 0.42)');
			shade.addColorStop(1, dark ? 'rgb(40 110 210 / 0.6)' : 'rgb(50 130 230 / 0.6)');
			ground.fillStyle = shade;
			ground.fill();
			ground.beginPath();
			for (let x = 0; x <= size.width + 8; x += 8) ground.lineTo(x, surface(x));
			ground.strokeStyle = dark ? 'rgb(200 235 255 / 0.9)' : 'rgb(60 140 225 / 0.7)';
			ground.lineWidth = 1.4;
			ground.stroke();
			for (const ring of rings) {
				ground.globalAlpha = 1 - ring.age / 0.9;
				ground.beginPath();
				ground.ellipse(ring.x, surface(ring.x) + 3, 3 + ring.age * 20, 1 + ring.age * 4, 0, 0, 7);
				ground.stroke();
			}
			ground.globalAlpha = 1;
		} else heap(ground, bed, tall, 0, cap[fine.pile]);
		stale = false;
	}
	function draw(due = true) {
		if (!fine) return;
		context.clearRect(0, 0, size.width, size.height);
		if (stale && due) drawFloor();
		if (shelf && ledge) heap(context, shelf, ledge.top + 1, ledge.left, 10);
		context.fillStyle = dark ? '#eef7ff' : '#7db4ea';
		context.strokeStyle = dark ? 'rgb(175 220 255 / 0.75)' : 'rgb(70 145 225 / 0.6)';
		context.lineWidth = 1.2;
		for (const one of grains) {
			context.globalAlpha = one.fade * calmNear(one) * (fine.pile === 'snow' && !one.name ? 0.55 + one.near * 0.45 : 0.95);
			if (fine.pile === 'water' && one.vy < 200) {
				context.beginPath();
				context.arc(one.x, one.y, one.size * 0.17, 0, 7);
				context.stroke();
			} else if (fine.pile === 'water') {
				context.beginPath();
				context.moveTo(one.x, one.y);
				context.lineTo(one.x - one.push * 0.02, one.y - one.size);
				context.stroke();
			} else if (one.name) pose(context, one, one.x, one.y, one.dying ? 0.5 : flat() ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(one.phase)));
			else {
				context.beginPath();
				context.arc(one.x, one.y, one.size, 0, 7);
				context.fill();
			}
		}
		context.globalAlpha = 1;
	}
	// Cuộn trang thì đồ trên thanh kính rơi xuống tiếp.
	function shake() {
		if (!shelf || shelf.empty || !ledge) return;
		const loose = (one, x, y) => grains.push(Object.assign(grain(true), one, { x: ledge.left + x, y: ledge.top - y, extra: true }));
		if (fine.pile === 'snow') for (let x = 4; x < shelf.width; x += 5) shelf.at(x) > 1 && loose({}, x, pick(0, shelf.at(x)));
		else for (const { name, size: side, x, y, turn } of shelf.bits) loose({ name, size: side, turn }, x, y);
		shelf.clear();
	}

	const busy = () => grains.filter((one) => one.extra).length > (small ? 130 : 260);
	// Hất tung: thêm một hạt bay từ (x, y), side là đà ngang, up là đà bay lên.
	function toss(x, y, side, up, more) {
		const one = grain(true);
		grains.push(Object.assign(one, { x, y, push: side, vy: -up, extra: true }, more));
	}
	const baseOf = (place) => (place === bed ? { top: size.height, left: 0 } : ledge);
	// Xúc một chỗ đã đọng rồi hất lên. side: gạt về bên nào và nhanh cỡ nào; 0 là hất đều hai bên.
	function scoop(place, x, radius, share, side, up) {
		if (busy()) return;
		lively = 0.6;
		stale = true;
		const { top, left: start } = baseOf(place);
		const fling = () => (side ? side * pick(0.3, 1) + pick(-40, 40) : pick(-1, 1) * 170);
		if (fine.pile === 'water') {
			if (!rings.some((ring) => ring.age < 0.25 && Math.abs(ring.x - x) < 16)) rings.push({ x, age: 0 });
			for (let i = 0; i < radius / 9; i++) toss(x + pick(-0.4, 0.4) * radius, top - water, fling(), pick(0.5, 1.3) * up);
			return;
		}
		const { area, loose } = place.dig(x, radius, share);
		for (const { name, size: side, x: at, y, turn } of loose) toss(start + at, top - y - 2, fling(), pick(0.3, 1) * up, { name, size: side, speed: pick(...fine.fall), turn });
		if (area < 6 || fine.pile !== 'snow') return;
		// Một phần tuyết dồn sang bên, phần còn lại tung lên.
		for (const way of side ? [Math.sign(side)] : [-1, 1]) place.add(x + way * radius * 1.2, area * (side ? 0.5 : 0.25), radius * 0.5);
		const many = Math.min(34, Math.ceil(area / 26));
		for (let i = 0; i < many; i++) toss(start + x + pick(-0.7, 0.7) * radius, top - place.at(x) - 2, fling(), pick(0.2, 1) * up, { name: null, size: pick(0.8, 3), mass: (area * 0.4) / many });
	}
	// Chỗ này có đang đọng gì không: chân trang hoặc mặt trên thanh kính.
	function find(x, y, slack) {
		if (y > size.height - Math.max(fine.pile === 'water' ? water : bed.at(x), 8) - slack) return [bed, x];
		if (shelf && ledge && x > ledge.left && x < ledge.right && y < ledge.top + 4 && y > ledge.top - shelf.at(x - ledge.left) - slack * 0.6 - 6) return [shelf, x - ledge.left];
		return null;
	}
	// Đồ trên đỉnh một chữ rơi xuống.
	function shed(letter) {
		const { top, runs } = settled.shape;
		const level = settled.of(letter);
		for (const run of runs) {
			if (run.letter !== letter || fine.pile === 'water') continue;
			const wide = run.at(-1)[0] - run[0][0];
			const many = Math.ceil(fine.pile === 'snow' ? (wide / 5) * (1 + Math.max(-0.8, level) * 0.4) : (wide / 14) * Math.max(0, level / 5));
			for (let i = 0; i < many; i++) {
				const [x, y] = run[Math.floor(Math.random() * run.length)];
				toss(x, top + y - 3, pick(-1, 1) * 60, pick(10, 120), fine.pile === 'snow' ? { name: null, size: pick(1, 3.4), speed: pick(60, 130) } : { size: pick(...fine.size) });
			}
		}
		cleared[letter] = time;
		rise();
	}

	return {
		falling,
		floor,
		// Con trỏ hoặc ngón tay đi từ from tới (x, y): gạt những gì nằm trên đường đi.
		sweep(from, x, y, slack) {
			if (!fine) return;
			const [dx, dy] = [x - from.x, y - from.y];
			const steps = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 14));
			for (let i = 1; i <= steps; i++) {
				const hit = find(from.x + (dx * i) / steps, from.y + (dy * i) / steps, slack);
				if (hit) scoop(...hit, 24, Math.min(0.7, 0.12 + Math.abs(dx) / 90), Math.max(-260, Math.min(260, dx * 9)) || 1, Math.min(380, 90 + Math.hypot(dx, dy) * 7));
			}
		},
		// hidden: bán kính bị thấu kính che, nắm hạt bung ra từ viền kính.
		// Chạm: vào chữ thì đồ trên chữ đó rơi, vào chỗ đọng thì tung lên, vào chỗ trống thì tỏa ra một nắm. Trả về chỗ đã chạm.
		tap(x, y, slack, hidden) {
			if (!fine) return '';
			const { shape } = settled;
			const letter = main && shape ? shape.glyphs.findIndex((glyph) => x > glyph.left - 4 && x < glyph.right + 4 && y > shape.top + glyph.top - 20 && y < shape.top + shape.height) : -1;
			if (letter >= 0) {
				shed(letter);
				return 'letter';
			}
			const hit = find(x, y, slack);
			if (hit) {
				scoop(...hit, hit[0] === bed ? 64 : 34, 0.85, 0, 330);
				return 'pile';
			}
			if (busy()) return 'air';
			for (let i = fine.pile === 'snow' ? 26 : 11; i > 0; i--) {
				const angle = pick(0, 6.28);
				const away = hidden * pick(0.6, 1);
				toss(x + Math.cos(angle) * away, y + Math.sin(angle) * away, Math.cos(angle) * pick(40, 220), 50 - Math.sin(angle) * pick(40, 190), {});
			}
			return 'air';
		},
		// Lắc điện thoại: mọi thứ tung lên.
		jolt() {
			if (!fine) return;
			if (main) settled.shape?.glyphs.forEach((_, letter) => shed(letter));
			if (shelf && ledge) scoop(shelf, shelf.width / 2, shelf.width / 2, 0.9, 0, 260);
			for (let i = 0.5; i < 6; i++) scoop(bed, (size.width * i) / 6, size.width / 11, 0.7, 0, 420);
		},
		get active() {
			return Boolean(fine);
		},
		// bar: thanh kính chiếm khoảng nào theo chiều ngang.
		resize(next, bar) {
			size = next;
			under = bar ?? under;
			if (!fine) return;
			for (const [canvas, target, tall] of [[falling, context, size.height], [floor, ground, depth()]]) {
				const [across, down] = [Math.round(size.width * density), Math.round(tall * density)];
				if (canvas.width === across && canvas.height === down) continue;
				canvas.width = across;
				canvas.height = down;
				canvas.style.height = `${tall}px`;
				target.setTransform(density, 0, 0, density, 0, 0);
			}
			bed.resize(size.width);
			if (under) bed.dip(under);
			stale = true;
		},
		// Đổi mùa thì dọn sạch, đọng lại từ đầu. next: mục fine của mùa đó, hoặc null khi tắt trang trí.
		start(next) {
			fine = next;
			grains = [];
			rings = [];
			time = water = 0;
			shelf = ledge = null;
			cleared = [];
			levels = '';
			falling.hidden = floor.hidden = !fine;
			if (!fine) return;
			bed = createBed(cap[fine.pile]);
			this.paint();
			this.resize(size);
			for (let i = count(); i > 0; i--) grains.push({ ...grain(true), fade: 0 });
			// Hình vẽ xong thì vẽ lại chỗ đã đọng.
			Promise.all((fine.pile === 'water' ? [] : fine.shapes).map((name) => sprite(name).ready)).then(() => {
				stale = true;
				if (calm.matches) draw();
			});
			skip(ahead || (calm.matches ? 60 : 0));
		},
		paint() {
			dark = isDark() !== host.classList.contains('flip');
			stale = true;
		},
		pause() {
			left ||= performance.now();
		},
		resume() {
			if (left) skip(Math.min(1800, (performance.now() - left) / 1000));
			left = 0;
		},
		blow(x, y, dx) {
			for (const one of grains) {
				const away = Math.hypot(one.x - x, one.y - y);
				if (away < 120) one.push = Math.max(-220, Math.min(220, one.push + dx * (1 - away / 120) * 5));
			}
		},
		still() {
			for (const one of grains) one.fade = 1;
			draw();
		},
		step(dt, next) {
			if (!fine) return;
			if (fine.pile === 'water') next = null;
			if (next) {
				const first = !shelf;
				shelf ??= createBed(fine.pile === 'snow' ? 13 : 12, 26);
				shelf.resize(next.right - next.left);
				if (first && ahead) for (let i = 0; i < 160; i++) lay(shelf, grain(false), Math.random() * shelf.width);
			} else shake();
			if (next || shelf?.empty !== false) ledge = next;
			time += dt;
			const slow = Math.exp(-dt * 1.6);
			const wind = fine.wind + tilt.x * (fine.pile === 'water' ? 160 : 70);
			grains = grains.filter((one) => {
				one.phase += one.rate * dt * (fine.pile === 'bits' ? 1.6 : 1);
				one.push *= slow;
				if (one.dying) {
					// Chỗ đọng đã đầy thì tan đi.
					one.dying -= dt;
					one.fade = Math.max(0, one.dying / 1.2);
				} else {
					one.fade = Math.min(1, one.fade + dt * 1.5);
					one.turn += one.spin * dt * 1.4;
					const before = one.y;
					one.x += (wind * (0.5 + one.near) + (fine.pile === 'water' ? 0 : fine.sway * Math.cos(one.phase))) * dt + one.push * dt;
					one.vy += (one.speed - one.vy) * (1 - Math.exp(-dt * (fine.pile === 'water' ? 2 : 3)));
					one.y += one.vy * dt;
					const onShelf = next && one.x > next.left && one.x < next.right;
					const landing = one.vy >= 0; // đang bay lên thì chưa đậu
					if (landing && onShelf && before <= next.top - shelf.at(one.x - next.left) + 1 && one.y > next.top - shelf.at(one.x - next.left) && lay(shelf, one, one.x - next.left)) one.dying = -1;
					else if (landing && one.y > size.height - (fine.pile === 'water' ? water : bed.at(one.x))) {
						if (fine.pile === 'water') rings.push({ x: one.x, age: 0 });
						if (fine.pile === 'water' || lay(bed, one, one.x)) one.dying = -1;
						else one.dying = 1.2;
						stale = true;
					}
				}
				if (one.x > size.width * 1.05) one.x = -size.width * 0.04;
				if (one.x < -size.width * 0.05) one.x = size.width * 1.04;
				if (one.dying < 0 || (one.dying && !one.fade)) {
					if (one.extra) return false;
					Object.assign(one, { name: null }, grain(false));
				}
				return true;
			});
			if (fine.pile === 'water') {
				rings = rings.filter((ring) => (ring.age += dt) < 0.9);
				stale = true;
			}
			// Khối tuyết chỉ cần vẽ lại vài lần mỗi giây.
			drawn += dt;
			const due = drawn > 0.12;
			if (due) {
				drawn = 0;
				if (fine.pile === 'snow') {
					bed.smooth();
					shelf?.smooth();
				}
				rise();
			}
			lively -= dt;
			draw(due || lively > 0 || fine.pile === 'water');
		}
	};
}
