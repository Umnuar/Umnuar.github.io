import { afterSnap, apart, calm, drawText, isDark, onTheme, opaque, snapping, spring } from './theme.js';
import { onSky, sky } from './sky.js';
import { onTilt, tilt } from './tilt.js';

// Tên thành khối kính 3D. Nét chữ được đổi thành trường khoảng cách (mỗi điểm cách mép chữ bao xa),
// rồi shader dò tia qua khối chữ dày lên từ trường đó: khúc xạ lúc vào, lúc ra, và tách màu.

const FIELD_WIDTH = 1280;
const MORPH = 0.55; // giây để hình này chảy thành hình kia
const INFINITE = 1e20;
const TILT = { omega: 5.5, zeta: 0.62 };
const REST = { yaw: -0.2, pitch: 0.13 };
const coarse = matchMedia('(pointer: coarse)');
// Số điểm ảnh tối đa mỗi khung hình; điện thoại vẽ ít hơn.
const BUDGET = coarse.matches ? 0.45e6 : 1.7e6;

const VERTEX = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }';
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D field;
uniform sampler2D former; // hình cũ, lúc chữ đang chảy thành số
uniform float blend;    // 0 là hình cũ, 1 là hình mới
uniform vec2 size;      // khung vẽ, tính bằng px CSS
uniform float pixel;    // một điểm ảnh rộng bao nhiêu px CSS
uniform float em;       // cỡ chữ
uniform mat3 turn;      // khối chữ xoay thế nào
uniform vec2 lamp;      // hướng đèn chính
uniform vec3 sun;       // chỗ mặt trời (hoặc trăng) và độ mạnh, để đổ bóng
uniform float dark;
out vec4 color;

const int STEPS = ${coarse.matches ? 28 : 44};
float DEPTH, ROUND;

float inside(vec2 p) {
	vec2 at = vec2(p.x, -p.y) / size + 0.5;
	float now = texture(field, at).r;
	if (blend >= 1.0) return now;
	return mix(texture(former, at).r, now, blend) + em * 0.05 * sin(blend * 3.1416);
}
float map(vec3 p) {
	vec2 w = vec2(ROUND - inside(p.xy), abs(p.z) - DEPTH + ROUND);
	return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - ROUND;
}
vec3 normal(vec3 p) {
	vec2 e = vec2(1.0, -1.0) * max(pixel, em * 0.003);
	return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
float panel(vec2 at, vec2 half_, float soft) {
	vec2 d = abs(at) - half_;
	return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0));
}
// Phòng chụp: tấm nền sau lưng chữ, hai bên là vách tối (nền sáng) hoặc vách sáng (nền tối).
float behind(vec3 d) {
	float wall = smoothstep(0.1, 0.62, length(d.xy * vec2(1.0, 1.15)));
	wall *= 0.82 + 0.18 * cos(d.y * 13.0 + d.x * 5.0);
	return dark > 0.5 ? 0.05 + wall * 0.95 : 1.0 - wall * 0.97;
}
float lights(vec3 d) {
	float main_ = panel(d.xy - lamp, vec2(0.34, 0.1), 0.07);
	float strip = panel(d.xy - vec2(0.72, -0.25), vec2(0.04, 0.5), 0.06);
	return (main_ * 1.25 * sun.z + strip * 0.55) * step(0.0, d.z);
}
void main() {
	DEPTH = em * 0.085;
	ROUND = em * 0.052;
	vec2 at = (gl_FragCoord.xy * pixel - size * 0.5);
	float eye = size.x * 1.9;
	vec3 from = vec3(0.0, 0.0, eye) * turn;
	vec3 ray = normalize(vec3(at, -eye)) * turn;

	// Bóng đổ mềm xuống nền.
	vec2 floor_ = (from - ray * from.z / ray.z).xy;
	// Mặt trời càng thấp thì bóng càng dài và càng nhòe.
	vec2 shadow = vec2(sun.x * 0.24, 0.1 - sun.y * 0.12);
	float shade = smoothstep(-0.12 - abs(sun.x) * 0.08, 0.06, inside(floor_ + shadow * em) / em);
	vec4 ground = vec4(vec3(0.0), shade * (dark > 0.5 ? 0.0 : 0.17));

	// Chỉ dò trong lát dày chứa khối chữ.
	float a = (DEPTH - from.z) / ray.z;
	float b = (-DEPTH - from.z) / ray.z;
	float t = min(a, b);
	float last = max(a, b);
	float nearest = 1e9;
	float best = t;
	for (int i = 0; i < STEPS; i++) {
		float d = map(from + ray * t);
		if (d < nearest) { nearest = d; best = t; }
		if (d < pixel * 0.15 || t > last) break;
		t += d;
	}
	float cover = 1.0 - smoothstep(0.0, pixel * 1.3, nearest);
	if (cover <= 0.0) { color = ground; return; }

	vec3 p = from + ray * best;
	vec3 n = normal(p);
	float facing = max(0.0, -dot(ray, n));
	float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 5.0);

	// Vào trong kính rồi dò tới mặt sau.
	vec3 go = refract(ray, n, 1.0 / 1.5);
	float s = em * 0.012;
	for (int i = 0; i < 14; i++) {
		float d = -map(p + go * s);
		if (d < pixel * 0.3) break;
		s += max(d, pixel * 0.5);
	}
	vec3 back = normal(p + go * s);
	vec3 seen;
	for (int k = 0; k < 3; k++) {
		vec3 leave = refract(go, -back, 1.42 + float(k) * 0.075);
		if (dot(leave, leave) < 0.01) leave = reflect(go, back);
		vec3 world = turn * leave;
		seen[k] = behind(world) + lights(world) * 0.35;
	}
	// Kính hun khói: càng dày càng ngả về màu mực, để tên vẫn đọc được từ xa.
	float clear = exp(-s / em * 5.2);
	float rise = clamp(p.y / em + 0.5, 0.0, 1.0); // phía trên trong hơn, phía dưới đậm hơn
	vec3 body = mix(vec3(dark > 0.5 ? 0.92 : 0.01), seen, (0.16 + 0.7 * clear) * mix(0.42, 1.05, rise));

	vec3 bounce = turn * reflect(ray, n);
	float shine = lights(bounce);
	vec3 lit = body * (1.0 - fresnel) + fresnel * (0.35 + 0.45 * bounce.y) + shine * (0.38 + 0.6 * fresnel);
	color = vec4(clamp(lit, 0.0, 1.0), 1.0) * cover + ground * (1.0 - cover);
}`;

// Khoảng cách bình phương tới điểm gần nhất, từng hàng một (Felzenszwalb và Huttenlocher).
function distances(grid, offset, stride, length, f, v, z) {
	v[0] = 0;
	z[0] = -INFINITE;
	z[1] = INFINITE;
	f[0] = grid[offset];
	for (let q = 1, k = 0, s = 0; q < length; q++) {
		f[q] = grid[offset + q * stride];
		do {
			const r = v[k];
			s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
		} while (s <= z[k] && --k > -1);
		k++;
		v[k] = q;
		z[k] = s;
		z[k + 1] = INFINITE;
	}
	for (let q = 0, k = 0; q < length; q++) {
		while (z[k + 1] < q) k++;
		const r = v[k];
		grid[offset + q * stride] = f[r] + (q - r) ** 2;
	}
}
function signedDistance(alpha, width, height) {
	const outer = new Float64Array(width * height).fill(INFINITE);
	const inner = new Float64Array(width * height);
	for (let i = 0; i < outer.length; i++) {
		const a = alpha[i * 4 + 3] / 255;
		if (!a) continue;
		if (a === 1) {
			outer[i] = 0;
			inner[i] = INFINITE;
			continue;
		}
		const d = 0.5 - a;
		outer[i] = d > 0 ? d * d : 0;
		inner[i] = d < 0 ? d * d : 0;
	}
	const most = Math.max(width, height);
	const work = [new Float64Array(most), new Uint16Array(most), new Float64Array(most + 1)];
	for (const grid of [outer, inner]) {
		for (let x = 0; x < width; x++) distances(grid, x, width, height, ...work);
		for (let y = 0; y < height; y++) distances(grid, y * width, 1, width, ...work);
	}
	let field = Float32Array.from(outer, (value, i) => Math.sqrt(inner[i]) - Math.sqrt(value));
	// Làm mịn nhẹ để mặt vát không bị gợn.
	for (let pass = 0; pass < 4; pass++) {
		const next = field.slice();
		for (let y = 1; y < height - 1; y++) {
			for (let x = 1, i = y * width + 1; x < width - 1; x++, i++) {
				next[i] = (field[i] * 4 + (field[i - 1] + field[i + 1] + field[i - width] + field[i + width]) * 2 + field[i - width - 1] + field[i - width + 1] + field[i + width - 1] + field[i + width + 1]) / 16;
			}
		}
		field = next;
	}
	return field;
}

// changed() được gọi mỗi khi khối chữ vẽ lại, để thấu kính chép theo; lost() khi máy thu hồi bộ nhớ đồ họa.
export function createLetters(hero, changed, lost) {
	const name = hero.querySelector('h1');
	const canvas = document.createElement('canvas');
	canvas.className = 'letters';
	canvas.setAttribute('aria-hidden', 'true');
	const letters = { active: false, canvas, box: null, resize, stop };
	const gl = !opaque.matches && canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: apart });
	if (!gl) return letters;

	const program = gl.createProgram();
	for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	const parallel = gl.getExtension('KHR_parallel_shader_compile');
	const yaw = { x: -0.55, v: 0 };
	const pitch = { x: 0.3, v: 0 };
	const goal = { ...REST };
	const sun = { x: sky.x, y: sky.y };
	const uniforms = {};
	let shape = null; // hình đang vẽ: { texture, em }
	let former = null;
	let blend = 1;
	const stage = { on: false, shapes: new Map(), time: 0 }; // lúc đếm ngược: khung vẽ phủ cả đầu trang
	let ready = false;
	let stopped = false;
	let quality = 1;
	let frame = 0;
	let last = 0;
	let slow = [];
	let pace = 24; // khung hình lâu hơn ngần này mili giây thì coi là chậm
	let before = 0;
	let frozen = false;

	function stop() {
		if (stopped) return;
		stopped = true;
		letters.active = false;
		cancelAnimationFrame(frame);
		hero.classList.remove('solid');
		canvas.remove();
		changed(true);
	}
	canvas.addEventListener(
		'webglcontextlost',
		() => {
			if (stopped) return;
			stop();
			lost();
		},
		{ once: true }
	);

	// Đổi nét vẽ trong khung box thành trường khoảng cách trên card đồ họa. paint() trả về cỡ chữ.
	function carve(box, wide, paint) {
		const scale = wide / box.width;
		const height = Math.ceil(box.height * scale);
		const sheet = document.createElement('canvas');
		sheet.width = wide;
		sheet.height = height;
		const context = sheet.getContext('2d', { willReadFrequently: true });
		context.scale(scale, height / box.height);
		const em = paint(context);
		const field = signedDistance(context.getImageData(0, 0, wide, height).data, wide, height);
		for (let i = 0; i < field.length; i++) field[i] /= scale;
		const texture = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		for (const [key, value] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		]) gl.texParameteri(gl.TEXTURE_2D, key, value);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, wide, height, 0, gl.RED, gl.FLOAT, field);
		return { texture, em };
	}
	const forget = () => {
		for (const { texture } of stage.shapes.values()) gl.deleteTexture(texture);
		stage.shapes.clear();
	};
	// text rỗng là cái tên, nằm đúng chỗ của nó; số thì nằm giữa khoảng trống phía trên thanh kính.
	function shapeOf(text) {
		if (!stage.shapes.has(text)) {
			const box = { width: hero.clientWidth, height: Math.min(hero.clientHeight, innerHeight) };
			stage.shapes.set(text, carve(box, coarse.matches ? 384 : 800, (context) => {
				const area = hero.getBoundingClientRect();
				if (!text) return drawText(context, name, area);
				const { fontFamily, fontWeight } = getComputedStyle(name);
				const size = Math.min(box.height * 0.66, (box.width * 0.86) / (text.length * 0.6));
				context.font = `${fontWeight} ${size}px ${fontFamily}`;
				context.letterSpacing = `${-size * 0.03}px`;
				const { width, actualBoundingBoxAscent: tall } = context.measureText(text);
				context.fillText(text, (box.width - width) / 2, (box.height - 60) / 2 + tall / 2);
				return size;
			}));
		}
		return stage.shapes.get(text);
	}
	const turned = () => {
		const [cy, sy, cp, sp] = [Math.cos(yaw.x), Math.sin(yaw.x), Math.cos(pitch.x), Math.sin(pitch.x)];
		return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
	};
	// Khối chữ đang xoay thế nào, mắt ở đâu và mặt trước nhô ra bao nhiêu, cho những món đồ đội lên chữ.
	letters.pose = () => ({ turn: turned(), eye: letters.box.width * 1.9, depth: shape.em * 0.085 });
	letters.prepare = (text) => letters.active && shapeOf(text);
	// Cho khối chữ chảy thành text. Trả về false nếu máy không có khối chữ 3D.
	letters.morph = (text) => {
		if (!letters.active) return false;
		if (!stage.on) {
			stage.on = letters.staged = true;
			shape = shapeOf('');
			spread();
		}
		former = shape;
		shape = shapeOf(text);
		stage.time = 0;
		blend = calm.matches || frozen ? 1 : 0;
		if (blend) draw();
		else {
			yaw.v += 1.6;
			pitch.v -= 0.9;
			wake();
		}
		return true;
	};
	letters.settle = () => {
		if (!stage.on) return;
		stage.on = letters.staged = false;
		shape = former = null;
		blend = 1;
		forget();
		Object.assign(goal, REST);
		resize();
		changed(true);
	};
	function spread() {
		letters.box = { x: 0, y: 0, width: hero.clientWidth, height: Math.min(hero.clientHeight, innerHeight) };
		canvas.style.top = '0';
		canvas.style.height = `${letters.box.height}px`;
		fit();
	}

	function resize() {
		if (!ready || stopped) return;
		if (stage.on) {
			// Đổi cỡ màn hình giữa lúc đếm ngược: dựng lại hình đang hiện.
			const text = [...stage.shapes].find(([, one]) => one === shape)[0];
			forget();
			shape = shapeOf(text);
			blend = 1;
			spread();
			return draw();
		}
		forget();
		const area = hero.getBoundingClientRect();
		const text = name.getBoundingClientRect();
		const spare = text.height * 0.16;
		const box = { x: 0, y: text.top - area.top - spare, width: area.width, height: text.height + spare * 2 };
		if (!(box.width > 0)) return;
		letters.box = box;
		canvas.style.top = `${box.y}px`;
		canvas.style.height = `${box.height}px`;
		if (shape) gl.deleteTexture(shape.texture);
		shape = carve(box, FIELD_WIDTH, (context) => drawText(context, name, { left: area.left, top: area.top + box.y }));
		fit();
		draw();
	}
	function fit() {
		const { width, height } = letters.box;
		const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(BUDGET / (width * height))) * quality;
		canvas.width = Math.round(width * scale);
		canvas.height = Math.round(height * scale);
	}
	// Trình duyệt xóa canvas sau mỗi khung hình, nên ai cần chép khối chữ thì phải vẽ lại ngay trước đó.
	letters.redraw = draw;
	function draw() {
		if (!letters.box || !shape || stopped || snapping()) return;
		const melt = blend * blend * (3 - 2 * blend);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, (blend < 1 ? former : shape).texture);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, shape.texture);
		gl.uniform1i(uniforms.former, 1);
		gl.uniform1f(uniforms.blend, melt);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(uniforms.size, letters.box.width, letters.box.height);
		gl.uniform1f(uniforms.pixel, letters.box.width / canvas.width);
		gl.uniform1f(uniforms.em, blend < 1 ? former.em + (shape.em - former.em) * melt : shape.em);
		gl.uniform1f(uniforms.dark, isDark() ? 1 : 0);
		gl.uniform2f(uniforms.lamp, sun.x + yaw.x * 0.9, sun.y - pitch.x * 0.9);
		gl.uniform3f(uniforms.sun, sun.x, sun.y, sky.power);
		gl.uniformMatrix3fv(uniforms.turn, false, turned());
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		letters.active = true;
		changed();
	}
	// Máy không theo kịp thì giảm độ nét; vẫn không kịp thì khối chữ đứng yên, chỉ máy quá yếu mới về chữ phẳng.
	function judge(gap) {
		slow.push(gap);
		if (slow.length < 14) return;
		const typical = slow.sort((a, b) => a - b)[7];
		slow = [];
		if (typical <= pace) return;
		if (before && typical > before * 0.88 && typical < 45) {
			// Bớt nét mà không nhanh hơn: máy đang tự giới hạn 30 hình mỗi giây để tiết kiệm pin, không phải yếu.
			pace = 48;
			quality = Math.min(1, quality / 0.7);
			fit();
			return;
		}
		before = typical;
		if (quality >= 0.5) {
			quality *= 0.7;
			return fit();
		}
		if (typical > 150) return stop();
		frozen = true;
		blend = 1;
		quality = 0.85;
		Object.assign(yaw, { x: REST.yaw, v: 0 });
		Object.assign(pitch, { x: REST.pitch, v: 0 });
		fit();
		draw();
	}
	function step(now) {
		frame = 0;
		const gap = last ? now - last : 0;
		const dt = gap ? Math.min(0.05, gap / 1000) : 1 / 60;
		last = now;
		if (stage.on) {
			// Số lắc nhẹ theo từng giây.
			stage.time += dt;
			blend = Math.min(1, blend + dt / MORPH);
			goal.yaw = -0.24 + 0.2 * Math.sin(stage.time * 3);
			goal.pitch = REST.pitch;
		}
		spring(yaw, goal.yaw, TILT, dt);
		spring(pitch, goal.pitch, TILT, dt);
		const ease = 1 - Math.exp(-dt * 3);
		sun.x += (sky.x - sun.x) * ease;
		sun.y += (sky.y - sun.y) * ease;
		draw();
		if (gap && gap < 1000) judge(gap);
		if (frozen || stopped) return;
		const rest = Math.abs(yaw.x - goal.yaw) + Math.abs(pitch.x - goal.pitch) + (Math.abs(yaw.v) + Math.abs(pitch.v)) * 0.1 + Math.abs(sky.x - sun.x) * 0.1 < 0.0008;
		if (rest && !stage.on) last = 0;
		else wake();
	}
	function wake() {
		if (!frame && ready && !stopped && !frozen) frame = requestAnimationFrame(step);
	}

	hero.addEventListener(
		'pointermove',
		(event) => {
			if (event.pointerType !== 'mouse' || calm.matches || !letters.active) return;
			goal.yaw = (event.clientX / innerWidth - 0.5) * 0.62;
			goal.pitch = -(event.clientY / innerHeight - 0.5) * 0.5;
			wake();
		},
		{ passive: true }
	);
	hero.addEventListener('pointerleave', () => {
		Object.assign(goal, REST);
		if (!calm.matches) wake();
	});
	// Màn cảm ứng không có con trỏ: chữ ngửa dần theo tay cuộn và nghiêng theo điện thoại.
	// Bị chạm thì lắc một cái. side: từ -1 (mép trái) tới 1 (mép phải).
	letters.nudge = (side) => {
		if (calm.matches || !letters.active || stage.on) return;
		yaw.v += side * 1.6;
		pitch.v += 1.1;
		wake();
	};
	const handheld = () => {
		if (!coarse.matches || calm.matches || !letters.active || stage.on || scrollY > innerHeight || hero.closest('.away')) return;
		goal.pitch = REST.pitch - (scrollY / innerHeight) * 0.75 + tilt.y * 0.42;
		goal.yaw = REST.yaw + (scrollY / innerHeight) * 0.5 - tilt.x * 0.6;
		wake();
	};
	addEventListener('scroll', handheld, { passive: true });
	onTilt(handheld);
	onTheme(() => afterSnap(draw));
	onSky(() => {
		if (!calm.matches && !frozen) return wake();
		Object.assign(sun, { x: sky.x, y: sky.y });
		if (ready) draw();
	});

	// Chờ trình duyệt dịch shader xong ở luồng khác rồi mới thay chữ phẳng.
	const started = performance.now();
	setTimeout(function settle() {
		if (stopped) return;
		if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && performance.now() - started < 8000) return setTimeout(settle, 60);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return stop();
		gl.useProgram(program);
		for (const key of ['size', 'pixel', 'em', 'turn', 'lamp', 'sun', 'dark', 'former', 'blend']) uniforms[key] = gl.getUniformLocation(program, key);
		ready = true;
		if (calm.matches) {
			yaw.x = REST.yaw;
			pitch.x = REST.pitch;
		}
		name.after(canvas);
		resize();
		hero.classList.add('solid');
		changed(true);
		if (!calm.matches) wake();
	});
	return letters;
}
