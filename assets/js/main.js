(() => {
	'use strict';

	const THEME_KEY = 'umnuar-theme';
	const TIME_ZONE = 'Asia/Ho_Chi_Minh';
	const root = document.documentElement;
	const byId = (id) => document.getElementById(id);

	// Giao diện: theo hệ thống cho tới khi người xem tự chọn.
	const systemDark = matchMedia('(prefers-color-scheme: dark)');
	const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);
	const syncTheme = () => root.classList.toggle('is-dark', isDark());
	const themeButton = byId('theme-toggle');
	themeButton.hidden = false;
	themeButton.addEventListener('click', () => {
		root.dataset.theme = isDark() ? 'light' : 'dark';
		try {
			localStorage.setItem(THEME_KEY, root.dataset.theme);
		} catch {}
		syncTheme();
	});
	systemDark.addEventListener('change', syncTheme);
	syncTheme();

	// Giờ Việt Nam.
	const clock = byId('clock');
	const timeFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
	const updateClock = () => {
		clock.textContent = `Việt Nam, ${timeFormat.format(new Date())}`;
	};
	updateClock();
	setInterval(() => {
		const before = clock.textContent;
		updateClock();
		if (scene && clock.textContent !== before) captureScene();
	}, 10000);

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

	function refract(element, index) {
		const filter = document.createElementNS(SVG, 'filter');
		const map = document.createElementNS(SVG, 'feImage');
		const displace = document.createElementNS(SVG, 'feDisplacementMap');
		filter.id = `glass-${index}`;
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
	if (canRefract) document.querySelectorAll('.glass').forEach(refract);

	// Thấu kính trôi theo con trỏ; trên màn cảm ứng thì kéo bằng ngón tay.
	// Khúc xạ tính trên canvas nên trông giống nhau ở mọi trình duyệt.
	const lens = byId('lens');
	const hero = lens.parentElement;
	const lensCanvas = lens.querySelector('canvas');
	const lensContext = lensCanvas.getContext('2d');
	const density = Math.min(devicePixelRatio || 1, 2);
	let position = null;
	let velocity = { x: 0, y: 0 };
	let press = 0;
	let lensTime = 0;
	let dragging = false;
	let scene = null; // chữ của phần đầu trang: độ phủ mực và khoảng cách tới nét chữ gần nhất
	let fringes = null; // tại mỗi điểm: kênh đỏ và xanh lệch nhau bao nhiêu; -1 là ngoài mặt kính
	let reaches = null; // tại mỗi điểm: nét chữ phải cách xa bao nhiêu ô thì khỏi tính khúc xạ
	let frame = null; // ảnh dùng lại cho mọi khung hình
	let sizes = null; // cỡ của phần đầu trang và của kính, đo một lần cho tới khi đổi cỡ
	let rest = null; // chỗ kính nằm khi chưa ai chạm vào
	let bends = null; // với mỗi điểm trong kính: lấy mẫu ở đâu so với tâm
	lens.hidden = false;

	const TILE = 8;

	// Vẽ lại chữ của phần đầu trang vào bộ nhớ, từng ký tự tại đúng chỗ trình duyệt đặt nó.
	function captureScene() {
		const area = hero.getBoundingClientRect();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(area.width * density);
		canvas.height = Math.round(area.height * density);
		const context = canvas.getContext('2d', { willReadFrequently: true });
		context.scale(density, density);
		const range = document.createRange();
		const regions = []; // chỉ quét quanh các dòng chữ, bỏ qua khoảng trống
		for (const element of hero.querySelectorAll('h1, .lead, .clock')) {
			const style = getComputedStyle(element);
			context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
			const ascent = context.measureText('U').fontBoundingBoxAscent;
			context.globalAlpha = element.matches('.clock') ? 0.65 : 1;
			const node = element.firstChild;
			if (!node) continue;
			const around = element.getBoundingClientRect();
			const margin = parseFloat(style.fontSize) * 0.35;
			regions.push({
				left: Math.max(0, Math.floor((around.left - area.left - margin) * density)),
				top: Math.max(0, Math.floor((around.top - area.top - margin) * density)),
				right: Math.min(canvas.width, Math.ceil((around.right - area.left + margin) * density)),
				bottom: Math.min(canvas.height, Math.ceil((around.bottom - area.top + margin) * density))
			});
			for (let i = 0; i < node.length; i++) {
				range.setStart(node, i);
				range.setEnd(node, i + 1);
				const box = range.getBoundingClientRect();
				if (box.width) context.fillText(node.data[i], box.left - area.left, box.top - area.top + ascent);
			}
		}
		// Chừa lề trống quanh cảnh để lúc vẽ khỏi phải kiểm tra điểm nào nằm ngoài.
		const pad = Math.ceil(sizes.lens * density) + TILE;
		const columns = Math.ceil((canvas.width + pad * 2) / TILE);
		const rows = Math.ceil((canvas.height + pad * 2) / TILE);
		const width = columns * TILE;
		const ink = new Uint8Array(width * rows * TILE);
		// Ô nào có nét chữ đi qua thì khoảng cách là 0, các ô còn lại đếm số ô tới nét gần nhất.
		const gaps = new Uint8Array(columns * rows).fill(255);
		for (const { left, top, right, bottom } of regions) {
			if (right <= left || bottom <= top) continue;
			const pixels = new Uint32Array(context.getImageData(left, top, right - left, bottom - top).data.buffer);
			for (let y = top + pad, from = 0; y < bottom + pad; y++) {
				let to = y * width + left + pad;
				const row = ((y / TILE) | 0) * columns;
				const above = (((y - 1) / TILE) | 0) * columns;
				for (let x = left + pad; x < right + pad; x++, from++, to++) {
					const value = pixels[from] >>> 24;
					ink[to] = value;
					if (value !== ink[to - 1] || value !== ink[to - width]) {
						// Nét nằm giữa hai điểm, nên ô ở cả hai phía đều được tính.
						gaps[row + ((x / TILE) | 0)] = 0;
						gaps[row + (((x - 1) / TILE) | 0)] = 0;
						gaps[above + ((x / TILE) | 0)] = 0;
					}
				}
			}
		}
		for (let row = 1; row < rows; row++) {
			for (let i = row * columns + 1, end = i + columns - 2; i < end; i++) {
				gaps[i] = Math.min(gaps[i], gaps[i - 1] + 1, gaps[i - columns] + 1, gaps[i - columns - 1] + 1, gaps[i - columns + 1] + 1);
			}
		}
		for (let row = rows - 2; row >= 0; row--) {
			for (let i = (row + 1) * columns - 2, end = row * columns; i > end; i--) {
				gaps[i] = Math.min(gaps[i], gaps[i + 1] + 1, gaps[i + columns] + 1, gaps[i + columns + 1] + 1, gaps[i + columns - 1] + 1);
			}
		}
		scene = { ink, gaps, width, columns, pad };
	}

	// Giữa kính phóng to nhẹ, sát viền bẻ cong ra ngoài để gom cảnh xung quanh.
	// Tán sắc: thủy tinh bẻ ánh sáng xanh mạnh hơn ánh sáng đỏ, nên gần mép kính viền chữ tách màu.
	const DISPERSION = 0.09;
	const SAMPLES = density > 1 ? 1 : 4;
	function buildLens() {
		const size = Math.round(Math.round(sizes.lens) * density);
		if (frame?.width === size) return;
		frame = lensContext.createImageData(size, size);
		lensCanvas.width = lensCanvas.height = size;
		bends = new Float32Array(size * size * SAMPLES * 2);
		fringes = new Float32Array(size * size);
		reaches = new Uint8Array(size * size);
		const radius = size / 2;
		let i = 0;
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				const rim = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
				const fringe = rim > 1 + 2 / radius ? -1 : DISPERSION * Math.max(0, (rim - 0.5) / 0.5) ** 1.5;
				fringes[y * size + x] = fringe;
				reaches[y * size + x] = Math.ceil((Math.max(0, fringe) * 1.36 * radius + 2) / TILE);
				for (let k = 0; k < SAMPLES; k++) {
					const dx = (x + (SAMPLES === 1 ? 0.5 : 0.25 + (k & 1) * 0.5) - radius) / radius;
					const dy = (y + (SAMPLES === 1 ? 0.5 : 0.25 + (k >> 1) * 0.5) - radius) / radius;
					const r = Math.min(1, Math.hypot(dx, dy));
					const reach = (0.74 + 0.62 * r ** 7) * radius;
					bends[i++] = dx * reach;
					bends[i++] = dy * reach;
				}
			}
		}
	}

	function drawLens() {
		if (!scene || !bends) return;
		const { ink, gaps, width, columns, pad } = scene;
		const place = position ?? rest;
		const half = sizes.lens / 2;
		const within = (value, end) => Math.max(-half / 2, Math.min(end + half / 2, value + half)) * density - 0.5 + pad;
		const cx = within(place.x, sizes.width);
		const cy = within(place.y, sizes.height);
		const paper = isDark() ? 14 : 246;
		const span = ((isDark() ? 255 : 0) - paper) / 255;
		const sample = (x, y) => {
			const left = x | 0;
			const top = y | 0;
			const i = top * width + left;
			const a = ink[i];
			const b = ink[i + 1];
			const c = ink[i + width];
			const d = ink[i + width + 1];
			if (a === b && a === c && a === d) return a;
			const fx = x - left;
			const upper = a + (b - a) * fx;
			return upper + (c + (d - c) * fx - upper) * (y - top);
		};
		// Độ sáng của một điểm khi độ khúc xạ được nhân thêm "strength".
		const shade = (pixel, strength) => {
			let sum = 0;
			for (let k = 0, j = pixel * SAMPLES * 2; k < SAMPLES; k++, j += 2) sum += sample(cx + bends[j] * strength, cy + bends[j + 1] * strength);
			return (paper + (span * sum) / SAMPLES + 0.5) | 0;
		};
		const out = new Uint32Array(frame.data.buffer);
		for (let pixel = 0, j = 0; pixel < out.length; pixel++, j += SAMPLES * 2) {
			const fringe = fringes[pixel];
			if (fringe < 0) continue;
			const x = (cx + bends[j]) | 0;
			const y = (cy + bends[j + 1]) | 0;
			// Quanh đây không có nét chữ nào thì cả ba màu giống nhau, lấy luôn một điểm.
			if (gaps[((y / TILE) | 0) * columns + ((x / TILE) | 0)] > reaches[pixel]) {
				out[pixel] = 0xff000000 | (((paper + span * ink[y * width + x] + 0.5) | 0) * 0x010101);
				continue;
			}
			const green = shade(pixel, 1);
			const red = fringe ? shade(pixel, 1 - fringe) : green;
			const blue = fringe ? shade(pixel, 1 + fringe) : green;
			out[pixel] = 0xff000000 | (blue << 16) | (green << 8) | red;
		}
		lensContext.putImageData(frame, 0, 0);
	}

	function refreshLens() {
		sizes = { width: hero.offsetWidth, height: hero.offsetHeight, lens: parseFloat(getComputedStyle(lens).width) };
		if (!(sizes.lens > 0)) return;
		captureScene();
		buildLens();
		// Chưa ai chạm vào thì kính nằm trên chữ “u” của tên.
		const name = hero.querySelector('h1');
		rest = { x: sizes.width * 0.675 - sizes.lens / 2, y: name.offsetTop + name.offsetHeight * 0.53 - sizes.lens / 2 };
		if (!position) lens.style.transform = `translate(${rest.x}px, ${rest.y}px)`;
		drawLens();
	}
	document.fonts.ready.then(refreshLens);
	themeButton.addEventListener('click', drawLens);
	systemDark.addEventListener('change', drawLens);
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	let target = null;
	let lensFrame = 0;
	function moveLens() {
		lensFrame = 0;
		const now = performance.now();
		// Bước cố định 1/120 giây để lò xo giống nhau trên màn 60 và 120 Hz.
		let steps = lensTime ? Math.max(1, Math.min(6, Math.round((now - lensTime) / 8.33))) : 2;
		lensTime = now;
		if (calm.matches) {
			position = { ...target };
			velocity = { x: 0, y: 0 };
			press = dragging ? 1 : 0;
			steps = 0;
		}
		while (steps--) {
			for (const axis of ['x', 'y']) {
				velocity[axis] = (velocity[axis] + (target[axis] - position[axis]) * 0.012) * 0.86;
				position[axis] += velocity[axis];
			}
			press += ((dragging ? 1 : 0) - press) * 0.12;
		}
		// Gel: giãn theo hướng chạy, thóp lại theo chiều ngang, thể tích gần như giữ nguyên.
		const speed = Math.hypot(velocity.x, velocity.y);
		const stretch = Math.min(0.16, speed / 90);
		const heading = Math.atan2(velocity.y, velocity.x);
		const grow = 1 + press * 0.08;
		lens.style.transform = `translate(${position.x}px, ${position.y}px) rotate(${heading}rad) scale(${grow * (1 + stretch)}, ${grow * (1 - stretch * 0.8)}) rotate(${-heading}rad)`;
		lightLens();
		drawLens();
		const settled = Math.hypot(target.x - position.x, target.y - position.y) < 0.3 && speed < 0.05 && Math.abs((dragging ? 1 : 0) - press) < 0.01;
		if (settled) lensTime = 0;
		else lensFrame = requestAnimationFrame(moveLens);
	}
	// Đèn đứng yên phía trên bên trái phần đầu trang, nên vệt sáng đổi chỗ khi kính di chuyển.
	function lightLens() {
		const dx = sizes.width * 0.3 - (position.x + sizes.lens / 2);
		const dy = -sizes.height * 0.25 - (position.y + sizes.lens / 2);
		const length = Math.hypot(dx, dy) || 1;
		lens.style.setProperty('--lx', `${50 + (dx / length) * 32}%`);
		lens.style.setProperty('--ly', `${50 + (dy / length) * 32}%`);
		lens.style.setProperty('--press', press.toFixed(3));
	}
	function wakeLens() {
		if (!rest) return;
		if (!position) position = { ...rest };
		if (!target) target = { ...position };
		if (!lensFrame) lensFrame = requestAnimationFrame(moveLens);
	}
	lens.addEventListener('pointerdown', (event) => {
		dragging = true;
		lens.setPointerCapture(event.pointerId);
		wakeLens();
	});
	for (const type of ['pointerup', 'pointercancel']) lens.addEventListener(type, () => {
		dragging = false;
		wakeLens();
	});
	hero.addEventListener(
		'pointermove',
		(event) => {
			// Bỏ qua sự kiện trình duyệt tự phát khi con trỏ chưa hề di chuyển.
			if (!event.movementX && !event.movementY) return;
			if (!sizes || (!dragging && (event.pointerType !== 'mouse' || calm.matches))) return;
			const area = hero.getBoundingClientRect();
			const half = sizes.lens / 2;
			target = {
				x: Math.max(-half, Math.min(area.width - half, event.clientX - area.left - half)),
				y: Math.max(-half, Math.min(area.height - half, event.clientY - area.top - half))
			};
			wakeLens();
		},
		{ passive: true }
	);
	// Đổi cỡ màn hình thì trả thấu kính về chỗ ban đầu.
	let lastWidth = innerWidth;
	addEventListener('resize', () => {
		// Thanh địa chỉ trên điện thoại co giãn khi cuộn cũng báo đổi cỡ; phần đầu trang không đổi thì thôi.
		if (innerWidth === lastWidth) {
			if (!sizes || hero.offsetHeight !== sizes.height) refreshLens();
			return;
		}
		lastWidth = innerWidth;
		cancelAnimationFrame(lensFrame);
		lensFrame = 0;
		position = target = null;
		velocity = { x: 0, y: 0 };
		lensTime = 0;
		refreshLens();
	});

	// Thanh kính đổi sáng tối theo nền ngay bên dưới, để chữ luôn rõ.
	const bar = document.querySelector('.bar');
	let groundFrame = 0;
	function readGround() {
		groundFrame = 0;
		const box = bar.getBoundingClientRect();
		const under = document
			.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
			.find((element) => !bar.contains(element) && !element.closest('.lens'));
		if (!under) return;
		const light = under.closest('.shot') ? true : isDark() === Boolean(under.closest('.flip'));
		bar.dataset.ground = light ? 'light' : 'dark';
	}
	const queueGround = () => {
		if (groundFrame) return;
		groundFrame = requestAnimationFrame(() => {
			readGround();
			followSection();
		});
	};

	// Con trượt chỉ mục đang xem. Nó chỉ là lớp màu, không phải kính, để khỏi chồng kính lên kính.
	const thumb = bar.querySelector('.thumb');
	const stops = [...bar.querySelectorAll('a')].map((link) => ({ link, section: document.querySelector(link.hash) }));
	const glasses = document.querySelectorAll('.glass');
	let ambient = '-45deg';
	let current = null;
	function placeThumb() {
		bar.style.setProperty('--x', `${current.offsetLeft}px`);
		bar.style.setProperty('--w', `${current.offsetWidth}px`);
	}
	function followSection() {
		const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
		const passed = stops.filter(({ section }) => section.getBoundingClientRect().top <= innerHeight * 0.5);
		const next = (atEnd ? stops : passed).at(-1)?.link ?? stops[0].link;
		if (next !== current) {
			const first = !current;
			current?.removeAttribute('aria-current');
			current = next;
			placeThumb();
			current.setAttribute('aria-current', 'true');
			if (!first && !calm.matches) {
				thumb.animate([{ scale: '1 1' }, { scale: '1.14 0.8', offset: 0.3 }, { scale: '0.97 1.05', offset: 0.7 }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' });
			}
		}
		// Khi cuộn, đèn chạy vòng quanh viền kính.
		if (!calm.matches) ambient = `${-45 + (scrollY / innerHeight) * 50}deg`;
		for (const element of glasses) if (!element.classList.contains('lit')) element.style.setProperty('--light', ambient);
	}
	document.fonts.ready.then(() => {
		followSection();
		placeThumb();
		requestAnimationFrame(() => bar.classList.add('ready'));
	});

	// Kính sáng lên dưới con trỏ, viền bắt sáng về phía đó.
	for (const element of glasses) {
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
	}
	for (const type of ['scroll', 'resize', 'load']) addEventListener(type, queueGround, { passive: true });
	new ResizeObserver(() => current && placeThumb()).observe(bar);
	themeButton.addEventListener('click', queueGround);
	systemDark.addEventListener('change', queueGround);
	queueGround();

	// Chép email.
	const copyButton = byId('copy-email');
	if (navigator.clipboard) {
		const label = copyButton.textContent;
		let timer = 0;
		copyButton.hidden = false;
		copyButton.addEventListener('click', async () => {
			let message = 'Đã chép';
			try {
				await navigator.clipboard.writeText(copyButton.dataset.email);
			} catch {
				message = 'Chưa chép được';
			}
			copyButton.textContent = message;
			byId('live').textContent = message;
			clearTimeout(timer);
			timer = setTimeout(() => {
				copyButton.textContent = label;
				byId('live').textContent = '';
			}, 1800);
		});
	}
})();
