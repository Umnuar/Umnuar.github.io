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
				const edge = Math.max(0, Math.min(1, 1 - (radius - length) / bezel));
				const bend = edge ** 3;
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
			map.setAttribute('href', displacementMap(width, height, size * 0.4));
			displace.setAttribute('scale', size * 0.6);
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
	let scene = null; // độ phủ mực của chữ trong phần đầu trang, 0 tới 255
	let bends = null; // với mỗi điểm trong kính: lấy mẫu ở đâu so với tâm
	lens.hidden = false;

	// Vẽ lại chữ của phần đầu trang vào bộ nhớ, từng ký tự tại đúng chỗ trình duyệt đặt nó.
	function captureScene() {
		const area = hero.getBoundingClientRect();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(area.width * density);
		canvas.height = Math.round(area.height * density);
		const context = canvas.getContext('2d', { willReadFrequently: true });
		context.scale(density, density);
		const range = document.createRange();
		for (const element of hero.querySelectorAll('h1, .lead, .clock')) {
			const style = getComputedStyle(element);
			context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
			const ascent = context.measureText('U').fontBoundingBoxAscent;
			context.globalAlpha = element.matches('.clock') ? 0.65 : 1;
			const node = element.firstChild;
			if (!node) continue;
			for (let i = 0; i < node.length; i++) {
				range.setStart(node, i);
				range.setEnd(node, i + 1);
				const box = range.getBoundingClientRect();
				if (box.width) context.fillText(node.data[i], box.left - area.left, box.top - area.top + ascent);
			}
		}
		const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
		const ink = new Uint8Array(canvas.width * canvas.height);
		for (let i = 0; i < ink.length; i++) ink[i] = pixels[i * 4 + 3];
		scene = { ink, width: canvas.width, height: canvas.height };
	}

	// Giữa kính phóng to nhẹ, sát viền bẻ cong ra ngoài để gom cảnh xung quanh.
	const SAMPLES = density > 1 ? 1 : 4;
	function buildLens() {
		const size = Math.round(lens.offsetWidth * density);
		lensCanvas.width = lensCanvas.height = size;
		bends = new Float32Array(size * size * SAMPLES * 2);
		const radius = size / 2;
		let i = 0;
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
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
		const size = lensCanvas.width;
		const image = lensContext.createImageData(size, size);
		const area = hero.getBoundingClientRect();
		const box = lens.getBoundingClientRect();
		const cx = (box.left - area.left + box.width / 2) * density - 0.5;
		const cy = (box.top - area.top + box.height / 2) * density - 0.5;
		const { ink, width, height } = scene;
		const paper = isDark() ? 14 : 246;
		const span = (isDark() ? 255 : 0) - paper;
		const at = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : ink[y * width + x]);
		for (let i = 0, j = 0; i < image.data.length; i += 4) {
			let sum = 0;
			for (let k = 0; k < SAMPLES; k++) {
				const x = cx + bends[j++];
				const y = cy + bends[j++];
				const left = Math.floor(x);
				const top = Math.floor(y);
				const fx = x - left;
				const fy = y - top;
				sum += (at(left, top) * (1 - fx) + at(left + 1, top) * fx) * (1 - fy) + (at(left, top + 1) * (1 - fx) + at(left + 1, top + 1) * fx) * fy;
			}
			image.data[i] = image.data[i + 1] = image.data[i + 2] = paper + (span * sum) / (255 * SAMPLES);
			image.data[i + 3] = 255;
		}
		lensContext.putImageData(image, 0, 0);
	}

	function refreshLens() {
		captureScene();
		buildLens();
		// Chưa ai chạm vào thì kính nằm trên chữ “u” của tên.
		if (!position) {
			const name = hero.querySelector('h1');
			const y = name.offsetTop + name.offsetHeight * 0.53 - lens.offsetHeight / 2;
			lens.style.transform = `translate(${hero.offsetWidth * 0.675 - lens.offsetWidth / 2}px, ${y}px)`;
		}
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
		const ease = calm.matches ? 1 : 0.14;
		position.x += (target.x - position.x) * ease;
		position.y += (target.y - position.y) * ease;
		lens.style.transform = `translate(${position.x - lens.offsetLeft}px, ${position.y - lens.offsetTop}px)`;
		drawLens();
		if (Math.hypot(target.x - position.x, target.y - position.y) > 0.3) lensFrame = requestAnimationFrame(moveLens);
	}
	let dragging = false;
	lens.addEventListener('pointerdown', (event) => {
		dragging = true;
		lens.setPointerCapture(event.pointerId);
	});
	for (const type of ['pointerup', 'pointercancel']) lens.addEventListener(type, () => (dragging = false));
	hero.addEventListener(
		'pointermove',
		(event) => {
			// Bỏ qua sự kiện trình duyệt tự phát khi con trỏ chưa hề di chuyển.
			if (!event.movementX && !event.movementY) return;
			if (!dragging && (event.pointerType !== 'mouse' || calm.matches)) return;
			const area = hero.getBoundingClientRect();
			const half = lens.offsetWidth / 2;
			if (!position) {
				const box = lens.getBoundingClientRect();
				position = { x: box.left - area.left, y: box.top - area.top };
			}
			target = {
				x: Math.max(-half, Math.min(area.width - half, event.clientX - area.left - half)),
				y: Math.max(-half, Math.min(area.height - half, event.clientY - area.top - half))
			};
			if (!lensFrame) lensFrame = requestAnimationFrame(moveLens);
		},
		{ passive: true }
	);
	// Đổi cỡ màn hình thì trả thấu kính về chỗ ban đầu.
	let lastWidth = innerWidth;
	addEventListener('resize', () => {
		if (innerWidth === lastWidth) return refreshLens();
		lastWidth = innerWidth;
		cancelAnimationFrame(lensFrame);
		lensFrame = 0;
		position = null;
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
		if (!groundFrame) groundFrame = requestAnimationFrame(readGround);
	};
	for (const type of ['scroll', 'resize', 'load']) addEventListener(type, queueGround, { passive: true });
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
