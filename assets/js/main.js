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
		if (!scene || clock.textContent === before) return;
		captureScene();
		drawLens();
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
	// Khúc xạ tự tính (WebGL2, dự phòng canvas 2D) nên trông giống nhau ở mọi trình duyệt.
	const lens = byId('lens');
	const hero = lens.parentElement;
	let lensCanvas = lens.querySelector('canvas');
	let gpu = null; // vẽ bằng card đồ họa; không có thì vẽ bằng CPU trên canvas 2D
	let lensContext = null;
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

	// Chép một dòng chữ sang canvas, từng ký tự tại đúng chỗ trình duyệt đặt nó.
	const range = document.createRange();
	function drawText(context, element, area) {
		const style = getComputedStyle(element);
		context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		const ascent = context.measureText('U').fontBoundingBoxAscent;
		const node = element.firstChild;
		for (let i = 0; i < (node?.length ?? 0); i++) {
			range.setStart(node, i);
			range.setEnd(node, i + 1);
			const box = range.getBoundingClientRect();
			if (box.width) context.fillText(node.data[i], box.left - area.left, box.top - area.top + ascent);
		}
		return parseFloat(style.fontSize);
	}

	// Vẽ lại chữ của phần đầu trang vào bộ nhớ.
	function captureScene() {
		const area = hero.getBoundingClientRect();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(area.width * density);
		canvas.height = Math.round(area.height * density);
		const context = canvas.getContext('2d', { willReadFrequently: !gpu });
		context.scale(density, density);
		const regions = []; // chỉ quét quanh các dòng chữ, bỏ qua khoảng trống
		for (const element of hero.querySelectorAll('h1, .lead, .clock')) {
			context.globalAlpha = element.matches('.clock') ? 0.65 : 1;
			const margin = drawText(context, element, area) * 0.35;
			const around = element.getBoundingClientRect();
			regions.push({
				left: Math.max(0, Math.floor((around.left - area.left - margin) * density)),
				top: Math.max(0, Math.floor((around.top - area.top - margin) * density)),
				right: Math.min(canvas.width, Math.ceil((around.right - area.left + margin) * density)),
				bottom: Math.min(canvas.height, Math.ceil((around.bottom - area.top + margin) * density))
			});
		}
		if (gpu) {
			scene = { width: canvas.width, height: canvas.height };
			gpu.upload(canvas);
			return;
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

	// Cùng phép khúc xạ như bản CPU bên dưới, nhưng card đồ họa tính mọi điểm cùng lúc.
	function createGpu() {
		// Máy không có card đồ họa thật thì bản CPU nhanh hơn, nên từ chối WebGL giả lập.
		const gl = lensCanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
		const info = gl?.getExtension('WEBGL_debug_renderer_info');
		if (!gl || /swiftshader|llvmpipe|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) return null;
		const program = gl.createProgram();
		for (const [type, source] of [
			[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }'],
			[
				gl.FRAGMENT_SHADER,
				`#version 300 es
				precision highp float;
				uniform sampler2D scene;
				uniform vec2 centre, sceneSize;
				uniform float size, paper, ink;
				out vec4 color;
				float cover(vec2 bend) { return texture(scene, (centre + bend) / sceneSize).a; }
				void main() {
					float radius = size / 2.0;
					vec2 at = vec2(gl_FragCoord.x, size - gl_FragCoord.y) - radius;
					float fringe = ${DISPERSION} * pow(max(0.0, length(at) / radius - 0.5) * 2.0, 1.5);
					vec3 sum = vec3(0.0);
					for (int k = 0; k < ${SAMPLES}; k++) {
						vec2 d = (at + ${SAMPLES === 1 ? 'vec2(0.0)' : 'vec2(k & 1, k >> 1) * 0.5 - 0.25'}) / radius;
						vec2 bend = d * (0.74 + 0.62 * pow(min(1.0, length(d)), 7.0)) * radius;
						sum += vec3(cover(bend * (1.0 - fringe)), cover(bend), cover(bend * (1.0 + fringe)));
					}
					color = vec4(mix(vec3(paper), vec3(ink), sum / ${SAMPLES}.0), 1.0);
				}`
			]
		]) {
			const shader = gl.createShader(type);
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
		gl.useProgram(program);
		const uniform = (name) => gl.getUniformLocation(program, name);
		const [centre, sceneSize, size, paper, ink] = ['centre', 'sceneSize', 'size', 'paper', 'ink'].map(uniform);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		for (const [key, value] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		]) gl.texParameteri(gl.TEXTURE_2D, key, value);
		lensCanvas.addEventListener('webglcontextlost', useCpu, { once: true });
		return {
			limit: gl.getParameter(gl.MAX_TEXTURE_SIZE),
			upload(canvas) {
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
			},
			draw(x, y, dark) {
				gl.viewport(0, 0, lensCanvas.width, lensCanvas.height);
				gl.uniform2f(centre, x, y);
				gl.uniform2f(sceneSize, scene.width, scene.height);
				gl.uniform1f(size, lensCanvas.width);
				gl.uniform1f(paper, (dark ? 14 : 246) / 255);
				gl.uniform1f(ink, dark ? 1 : 0);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
		};
	}
	// Một canvas đã dùng WebGL thì không đổi sang 2D được, nên thay canvas mới.
	function useCpu() {
		const fresh = document.createElement('canvas');
		lensCanvas.replaceWith(fresh);
		lensCanvas = fresh;
		gpu = null;
		lensContext = lensCanvas.getContext('2d');
		if (sizes) refreshLens();
	}
	gpu = createGpu();
	if (!gpu) useCpu();

	function buildLens() {
		const size = Math.round(Math.round(sizes.lens) * density);
		if (gpu) {
			if (lensCanvas.width !== size) lensCanvas.width = lensCanvas.height = size;
			return;
		}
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
		if (!scene || !(gpu || bends)) return;
		const { ink, gaps, width, columns, pad } = scene;
		const place = position ?? rest;
		const half = sizes.lens / 2;
		const within = (value, end) => Math.max(-half / 2, Math.min(end + half / 2, value + half)) * density;
		const centreX = within(place.x, sizes.width);
		const centreY = within(place.y, sizes.height);
		if (gpu) {
			gpu.draw(centreX, centreY, isDark());
			return;
		}
		const cx = centreX - 0.5 + pad;
		const cy = centreY - 0.5 + pad;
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
		if (gpu && Math.max(sizes.width, sizes.height) * density > gpu.limit) return useCpu();
		captureScene();
		buildLens();
		// Chưa ai chạm vào thì kính nằm trên chữ “u” của tên.
		const name = hero.querySelector('h1');
		rest = { x: sizes.width * 0.675 - sizes.lens / 2, y: name.offsetTop + name.offsetHeight * 0.53 - sizes.lens / 2 };
		if (!position) lens.style.transform = `translate(${rest.x}px, ${rest.y}px)`;
		drawLens();
	}
	document.fonts.ready.then(refreshLens);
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

	// Con trượt chỉ mục đang xem. Đứng yên nó là lớp màu phẳng; khi chạy hoặc bị kéo nó phồng
	// thành giọt kính trong, phóng to và bẻ cong chữ nó lướt qua, rồi trở lại phẳng.
	const thumb = bar.querySelector('.thumb');
	const drop = bar.querySelector('.drop');
	const dropCanvas = drop.querySelector('canvas');
	const dropContext = dropCanvas.getContext('2d');
	const stops = [...bar.querySelectorAll('a')].map((link) => ({ link, section: document.querySelector(link.hash) }));
	const glasses = document.querySelectorAll('.glass');
	const opaque = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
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

	function spring(state, goal, { omega, zeta }, dt) {
		for (let left = dt; left > 0; left -= 1 / 240) {
			const step = Math.min(left, 1 / 240);
			state.v += (omega * omega * (goal - state.x) - 2 * zeta * omega * state.v) * step;
			state.x += state.v * step;
		}
	}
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
		const dark = bar.dataset.ground === 'dark';
		const paper = dark ? 20 : 245;
		const pen = dark ? 255 : 0;
		const cx = centre.x * density - 0.5;
		const cy = middle * density - 0.5;
		for (let y = 0, i = 0; y < height; y++) {
			const py = y + 0.5 - radius;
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
		const passed = stops.filter(({ section }) => section.getBoundingClientRect().top <= innerHeight * 0.5);
		const seen = (atEnd ? stops : passed).at(-1)?.link ?? stops[0].link;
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
	addEventListener('scrollend', () => chosen && release());

	// Chặn cú bấm mà trình duyệt tự phát ngay sau khi thả tay.
	function skipClick(element) {
		const swallow = (click) => {
			if (!click.isTrusted) return;
			click.preventDefault();
			click.stopPropagation();
		};
		element.addEventListener('click', swallow, true);
		setTimeout(() => element.removeEventListener('click', swallow, true));
	}

	// Kéo giọt kính bằng chuột hoặc ngón tay, thả ở đâu thì tới mục đó.
	bar.addEventListener('dragstart', (event) => event.preventDefault());
	bar.addEventListener('pointerdown', (event) => {
		const link = event.target.closest('a');
		if (!link || event.button || hold || !event.isPrimary) return;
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
			if (!moved) return;
			skipClick(bar);
			const target = nearest(x);
			if (at.type === 'pointerup' && target !== current) target.click();
		};
		addEventListener('pointermove', move, { passive: true });
		for (const type of ['pointerup', 'pointercancel']) addEventListener(type, end);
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
	new ResizeObserver(refreshBar).observe(bar);
	systemDark.addEventListener('change', queueGround);
	queueGround();

	// Đổi sáng tối: một vòng sóng kính lan ra từ nút, đi tới đâu trang đổi màu tới đó.
	function toggleTheme() {
		root.dataset.theme = isDark() ? 'light' : 'dark';
		try {
			localStorage.setItem(THEME_KEY, root.dataset.theme);
		} catch {}
		syncTheme();
		drawLens();
		readGround();
	}
	let sweep = null;
	themeButton.addEventListener('click', () => {
		if (!document.startViewTransition || calm.matches || opaque.matches) return toggleTheme();
		const box = themeButton.getBoundingClientRect();
		const x = box.left + box.width / 2;
		const y = box.top + box.height / 2;
		const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
		root.style.setProperty('--sweep-x', `${x}px`);
		root.style.setProperty('--sweep-y', `${y}px`);
		root.classList.add('sweeping');
		// Máy không có card đồ họa thì bỏ phần làm mờ và phóng cho nhẹ.
		root.classList.toggle('frosted', Boolean(gpu));
		const turn = document.startViewTransition(toggleTheme);
		sweep = turn;
		turn.ready
			.then(() => {
				const play = (part, frames, options) => root.animate(frames, { duration: 1100, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both', pseudoElement: `::view-transition-${part}`, ...options });
				play('new(root)', { clipPath: [0, reach].map((radius) => `circle(${radius}px at ${x}px ${y}px)`), scale: gpu ? [1.05, 1] : [1, 1] });
				// Trang cũ bị sóng đẩy nhẹ ra ngoài.
				play('old(root)', { scale: gpu ? [1, 1.03] : [1, 1] });
				play('group(sweep)', { '--sweep': ['0px', `${reach}px`] });
				play('group(sweep)', { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.8, 1] }, { easing: 'linear' });
			})
			.catch(() => {});
		turn.finished.finally(() => {
			if (sweep === turn) root.classList.remove('sweeping', 'frosted');
		});
	});

	// Nút kính kéo được như gel: đi theo tay một quãng ngắn, giãn dọc hướng kéo, thả ra thì nảy về.
	const PULL = { reach: 16, resistance: 0.55, stretch: 0.14 };
	for (const pill of document.querySelectorAll('.pill')) {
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
	}

	// Thông báo bằng kính, nổi lên ngay trên thanh điều hướng.
	const toast = byId('toast');
	let toastTimer = 0;
	function showToast(message, done) {
		toast.querySelector('span').textContent = message;
		toast.classList.toggle('failed', !done);
		toast.dataset.ground = bar.dataset.ground;
		// Bấm liên tiếp thì thông báo nảy lại từ đầu.
		toast.classList.remove('shown');
		toast.getBoundingClientRect();
		toast.classList.add('shown');
		byId('live').textContent = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => {
			toast.classList.remove('shown');
			byId('live').textContent = '';
		}, 2400);
	}

	// Chép email.
	const copyButton = byId('copy-email');
	if (navigator.clipboard) {
		copyButton.hidden = false;
		copyButton.addEventListener('click', async () => {
			try {
				await navigator.clipboard.writeText(copyButton.dataset.email);
				showToast('Đã chép email', true);
			} catch {
				showToast('Chưa chép được email', false);
			}
		});
	}
})();
