import { afterSnap, apart, calm, density, drawText, graphics, isDark, onTheme, snapping } from './theme.js';
import { createLetters } from './letters.js';

const TILE = 8;
// Giữa kính phóng to nhẹ, sát viền bẻ cong ra ngoài để gom cảnh xung quanh.
// Tán sắc: thủy tinh bẻ ánh sáng xanh mạnh hơn ánh sáng đỏ, nên gần mép kính viền chữ tách màu.
const DISPERSION = 0.09;
const SAMPLES = density > 1 ? 1 : 4;

// Thấu kính trôi theo con trỏ trong vùng chứa; trên màn cảm ứng thì kéo bằng ngón tay.
// Khúc xạ tự tính (WebGL2, dự phòng canvas 2D) nên trông giống nhau ở mọi trình duyệt.
// text: những dòng chữ kính nhìn thấy; spot(): chỗ kính nằm nghỉ, gồm [dòng làm mốc, phần bề ngang vùng chứa, phần chiều cao của dòng đó]; solid: có khối chữ 3D;
// picture(): những hình nằm sau chữ mà kính cũng nhìn thấy; dress(): đồ cái tên đang mặc (dress.js).
// floor(): chừa bao nhiêu px ở đáy, để kính không che chỗ tuyết đang được gạt.
export function createLens(host, { text, spot, solid = false, picture = () => [], dress = () => null, floor = () => 0 }) {
	const lens = host.querySelector('.lens');
	const flipped = Boolean(host.closest('.flip'));
	const dark = () => isDark() !== flipped;
	let lensCanvas = lens.querySelector('canvas');
	let gpu = null; // vẽ bằng card đồ họa; không có thì vẽ bằng CPU trên canvas 2D
	let lensContext = null;
	let position = null;
	let velocity = { x: 0, y: 0 };
	let press = 0;
	let lensTime = 0;
	let dragging = false;
	let scene = null; // chữ nằm dưới kính: độ phủ mực và khoảng cách tới nét chữ gần nhất
	let fringes = null; // tại mỗi điểm: kênh đỏ và xanh lệch nhau bao nhiêu; -1 là ngoài mặt kính
	let reaches = null; // tại mỗi điểm: nét chữ phải cách xa bao nhiêu ô thì khỏi tính khúc xạ
	let frame = null; // ảnh dùng lại cho mọi khung hình
	let sizes = null; // cỡ của vùng chứa và của kính, đo một lần cho tới khi đổi cỡ
	let rest = null; // chỗ kính nằm khi chưa ai chạm vào
	let bends = null; // với mỗi điểm trong kính: lấy mẫu ở đâu so với tâm

	// Vẽ lại chữ trong vùng chứa vào bộ nhớ.
	function captureScene() {
		const area = host.getBoundingClientRect();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(area.width * density);
		canvas.height = Math.round(area.height * density);
		const context = canvas.getContext('2d', { willReadFrequently: !gpu });
		context.scale(density, density);
		context.fillStyle = dark() ? '#fff' : '#000';
		const regions = []; // chỉ quét quanh các dòng chữ, bỏ qua khoảng trống
		for (const element of host.querySelectorAll(text)) {
			// Khối chữ 3D được chép sang riêng.
			if (letters?.active && element.matches('h1')) continue;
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
		// Chữ phẳng thì đồ mặc cũng phẳng, chép chung vào cảnh.
		for (const behind of [...picture(), !letters?.active && dress()?.copy()].filter(Boolean)) {
			context.globalAlpha = 1;
			context.drawImage(gpu ? behind.canvas : behind.mono(), behind.x, behind.y, behind.width, behind.height);
			regions.push({
				left: Math.max(0, Math.floor(behind.x * density)),
				top: Math.max(0, Math.floor(behind.y * density)),
				right: Math.min(canvas.width, Math.ceil((behind.x + behind.width) * density)),
				bottom: Math.min(canvas.height, Math.ceil((behind.y + behind.height) * density))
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

	// Cùng phép khúc xạ như bản CPU bên dưới, nhưng card đồ họa tính mọi điểm cùng lúc.
	function createGpu() {
		// Máy không có card đồ họa thật thì bản CPU nhanh hơn, nên từ chối WebGL giả lập.
		const gl = lensCanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: apart, failIfMajorPerformanceCaveat: true });
		const info = gl?.getExtension('WEBGL_debug_renderer_info');
		if (!gl || /swiftshader|llvmpipe|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) return null;
		const program = gl.createProgram();
		for (const [type, source] of [
			[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }'],
			[
				gl.FRAGMENT_SHADER,
				`#version 300 es
				precision highp float;
				uniform sampler2D scene, letters, dress;
				uniform vec2 centre, sceneSize;
				uniform vec4 lettersBox; // chỗ của khối chữ 3D trong cảnh; bề rộng 0 là không có
				uniform vec4 dressBox; // khung của đồ mặc, tính từ tâm khối chữ
				uniform mat3 turn;
				uniform vec2 stand; // mắt ở xa bao nhiêu, đồ mặc nhô ra bao nhiêu
				uniform float size, paper;
				out vec4 color;
				vec3 look(vec2 bend) {
					vec4 drawn = texture(scene, (centre + bend) / sceneSize);
					vec3 flat_ = paper * (1.0 - drawn.a) + drawn.rgb;
					vec2 at = (centre + bend - lettersBox.xy) / max(lettersBox.zw, vec2(1.0));
					if (lettersBox.z == 0.0) return flat_;
					if (all(greaterThanEqual(at, vec2(0.0))) && all(lessThanEqual(at, vec2(1.0)))) {
						vec4 solid = texture(letters, at);
						flat_ = solid.rgb + flat_ * (1.0 - solid.a);
					}
					if (dressBox.z == 0.0) return flat_;
					// Tia nhìn cắt mặt phẳng của đồ mặc ở đâu.
					vec3 from = vec3(0.0, 0.0, stand.x) * turn;
					vec3 ray = vec3((at - 0.5) * lettersBox.zw * vec2(1.0, -1.0), -stand.x) * turn;
					vec2 hit = (from + ray * (stand.y - from.z) / ray.z).xy * vec2(1.0, -1.0);
					vec2 on = (hit - dressBox.xy) / dressBox.zw;
					if (any(lessThan(on, vec2(0.0))) || any(greaterThan(on, vec2(1.0)))) return flat_;
					vec4 worn = textureLod(dress, on, 0.0);
					return worn.rgb + flat_ * (1.0 - worn.a);
				}
				void main() {
					float radius = size / 2.0;
					vec2 at = vec2(gl_FragCoord.x, size - gl_FragCoord.y) - radius;
					float fringe = ${DISPERSION} * pow(max(0.0, length(at) / radius - 0.5) * 2.0, 1.5);
					vec3 sum = vec3(0.0);
					for (int k = 0; k < ${SAMPLES}; k++) {
						vec2 d = (at + ${SAMPLES === 1 ? 'vec2(0.0)' : 'vec2(k & 1, k >> 1) * 0.5 - 0.25'}) / radius;
						vec2 bend = d * (0.74 + 0.62 * pow(min(1.0, length(d)), 7.0)) * radius;
						sum += vec3(look(bend * (1.0 - fringe)).r, look(bend).g, look(bend * (1.0 + fringe)).b);
					}
					color = vec4(sum / ${SAMPLES}.0, 1.0);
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
		const [centre, sceneSize, size, paper, lettersBox, dressBox, turned, stand] = ['centre', 'sceneSize', 'size', 'paper', 'lettersBox', 'dressBox', 'turn', 'stand'].map(uniform);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.uniform1i(uniform('scene'), 0);
		gl.uniform1i(uniform('letters'), 1);
		gl.uniform1i(uniform('dress'), 2);
		let worn = null; // bản chép đồ mặc đang nằm trên card đồ họa
		for (const unit of [gl.TEXTURE2, gl.TEXTURE1, gl.TEXTURE0]) {
			gl.activeTexture(unit);
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
			for (const [key, value] of [
				[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
				[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
				[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
				[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
			]) gl.texParameteri(gl.TEXTURE_2D, key, value);
		}
		lensCanvas.addEventListener(
			'webglcontextlost',
			() => {
				if (!gpu) return;
				useCpu();
				whenBack(() => {
					swapCanvas();
					gpu = createGpu();
					if (!gpu) return useCpu();
					refreshLens();
					startLetters();
				});
			},
			{ once: true }
		);
		return {
			limit: gl.getParameter(gl.MAX_TEXTURE_SIZE),
			upload(canvas) {
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
			},
			uploadLetters({ active, canvas, box, pose }, copy) {
				if (!active) return gl.uniform4f(lettersBox, 0, 0, 0, 0);
				gl.activeTexture(gl.TEXTURE1);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
				if (copy && copy !== worn) {
					gl.activeTexture(gl.TEXTURE2);
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy.canvas);
				}
				worn = copy;
				gl.activeTexture(gl.TEXTURE0);
				gl.uniform4f(lettersBox, box.x * density, box.y * density, box.width * density, box.height * density);
				if (!copy) return gl.uniform4f(dressBox, 0, 0, 0, 0);
				const { turn, eye, depth } = pose();
				gl.uniform4f(dressBox, (copy.x - box.x - box.width / 2) * density, (copy.y - box.y - box.height / 2) * density, copy.width * density, copy.height * density);
				gl.uniformMatrix3fv(turned, false, turn);
				gl.uniform2f(stand, eye * density, depth * density);
			},
			draw(x, y) {
				gl.viewport(0, 0, lensCanvas.width, lensCanvas.height);
				gl.uniform2f(centre, x, y);
				gl.uniform2f(sceneSize, scene.width, scene.height);
				gl.uniform1f(size, lensCanvas.width);
				gl.uniform1f(paper, (dark() ? 14 : 246) / 255);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
		};
	}
	// Điện thoại hay thu hồi bộ nhớ đồ họa của trang đang nằm ở nền. Khi người xem quay lại thì dựng lại, tối đa ba lần.
	let revivals = 0;
	function whenBack(revive) {
		if (revivals++ >= 3) return;
		const attempt = () => {
			if (document.hidden) return document.addEventListener('visibilitychange', attempt, { once: true });
			revive();
		};
		setTimeout(attempt, 600);
	}
	// Một canvas đã dùng WebGL thì không đổi sang 2D được, nên thay canvas mới.
	function swapCanvas() {
		const fresh = document.createElement('canvas');
		lensCanvas.replaceWith(fresh);
		lensCanvas = fresh;
	}
	function useCpu() {
		gpu = null;
		letters?.stop();
		letters = null;
		frame = null;
		swapCanvas();
		lensContext = lensCanvas.getContext('2d');
		if (sizes) refreshLens();
	}
	let letters = null; // khối chữ 3D, chỉ có khi máy có card đồ họa thật
	gpu = createGpu();
	if (solid) graphics.real = Boolean(gpu);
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
		if (!scene || !(gpu || bends) || snapping()) return;
		const { ink, gaps, width, columns, pad } = scene;
		const place = position ?? rest;
		const half = sizes.lens / 2;
		const within = (value, end) => Math.max(-half / 2, Math.min(end + half / 2, value + half)) * density;
		const centreX = within(place.x, sizes.width);
		const centreY = within(place.y, sizes.height);
		if (gpu) {
			gpu.draw(centreX, centreY);
			return;
		}
		const cx = centreX - 0.5 + pad;
		const cy = centreY - 0.5 + pad;
		const paper = dark() ? 14 : 246;
		const span = ((dark() ? 255 : 0) - paper) / 255;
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
		lens.hidden = false;
		sizes = { width: host.offsetWidth, height: host.offsetHeight, lens: parseFloat(getComputedStyle(lens).width) };
		if (!(sizes.lens > 0)) return;
		if (gpu && Math.max(sizes.width, sizes.height) * density > gpu.limit) return useCpu();
		letters?.resize();
		captureScene();
		buildLens();
		// Chưa ai chạm vào thì kính nằm yên trên dòng chữ chính.
		const [anchor, across, down] = spot();
		const line = host.querySelector(anchor);
		rest = { x: sizes.width * across - sizes.lens / 2, y: line.offsetTop + line.offsetHeight * down - sizes.lens / 2 };
		if (!position) lens.style.transform = `translate(${rest.x}px, ${rest.y}px)`;
		drawLens();
	}
	function startLetters() {
		if (!gpu || !solid) return;
		letters = createLetters(
			host,
			(swapped) => {
				if (letters) dress()?.follow(letters);
				if (!gpu || !letters || letters.staged) return; // đang đếm ngược thì thấu kính ẩn
				if (swapped) captureScene();
				gpu.uploadLetters(letters, dress()?.copy());
				drawLens();
			},
			() => whenBack(() => gpu && startLetters())
		);
	}
	document.fonts.ready.then(() => {
		refreshLens();
		startLetters();
	});
	// Màu chữ nằm sẵn trong bản chép, nên đổi sáng tối thì chép lại.
	onTheme(() => afterSnap(() => {
		if (scene && gpu) captureScene();
		drawLens();
	}));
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
	// Đèn đứng yên phía trên bên trái vùng chứa, nên vệt sáng đổi chỗ khi kính di chuyển.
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
	let pressed = null;
	lens.addEventListener('pointerdown', (event) => {
		dragging = true;
		pressed = { x: event.clientX, y: event.clientY };
		lens.setPointerCapture(event.pointerId);
		wakeLens();
	});
	for (const type of ['pointerup', 'pointercancel']) lens.addEventListener(type, () => {
		dragging = false;
		wakeLens();
	});
	// Chạm vào kính mà không kéo thì cú chạm đi xuyên xuống liên kết nằm dưới.
	lens.addEventListener('click', (event) => {
		if (!pressed || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8) return;
		lens.style.pointerEvents = 'none';
		const link = document.elementFromPoint(event.clientX, event.clientY)?.closest('a, button');
		lens.style.pointerEvents = '';
		link?.click();
	});
	host.addEventListener(
		'pointermove',
		(event) => {
			// Bỏ qua sự kiện trình duyệt tự phát khi con trỏ chưa hề di chuyển.
			if (!event.movementX && !event.movementY) return;
			if (!sizes || (!dragging && (event.pointerType !== 'mouse' || calm.matches))) return;
			const area = host.getBoundingClientRect();
			const half = sizes.lens / 2;
			target = {
				x: Math.max(-half, Math.min(area.width - half, event.clientX - area.left - half)),
				y: Math.max(-half, Math.min(area.height - (floor() ? floor() + sizes.lens : half), event.clientY - area.top - half))
			};
			wakeLens();
		},
		{ passive: true }
	);
	// Đổi cỡ màn hình thì trả thấu kính về chỗ ban đầu.
	let lastWidth = innerWidth;
	addEventListener('resize', () => {
		// Thanh địa chỉ trên điện thoại co giãn khi cuộn cũng báo đổi cỡ; vùng chứa không đổi thì thôi.
		if (innerWidth === lastWidth) {
			if (!sizes || host.offsetHeight !== sizes.height) refreshLens();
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

	return {
		letters: () => letters,
		// Chữ trong vùng chứa vừa đổi.
		reread() {
			if (!scene) return;
			captureScene();
			// Khối chữ vẽ xong thì tự báo để kính chép theo.
			if (letters?.active && !letters.staged) return afterSnap(() => letters?.active && !letters.staged && letters.redraw());
			drawLens();
		},
		// Kính lướt từ ngoài mép trái vào chỗ nghỉ.
		enter() {
			if (!rest || calm.matches || position) return;
			position = { x: -sizes.lens * 1.2, y: rest.y };
			lens.style.transform = `translate(${position.x}px, ${position.y}px)`;
			target = { ...rest };
			wakeLens();
		},
		goHome() {
			if (!rest || !position || dragging) return;
			target = { ...rest };
			wakeLens();
		}
	};
}
