import { COLORS } from './colors.js';
import { density, isDark } from './theme.js';

// Pháo hoa nhiều màu nằm sau chữ kính: quả pháo bay lên, nổ thành chùm tia, tia chậm dần rồi rơi và tắt.
// colors: tên các màu; rich: đúng ngày lễ thì bắn dày hơn; dim(x, y): chỗ có chữ nhỏ thì tia nhạt đi.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
export function createFireworks(canvas, dim, colors) {
	const inks = colors.map((name) => COLORS[name].map(rgb));
	const context = canvas.getContext('2d');
	const scale = Math.min(density, 1.5);
	let size = { width: 0, height: 0 };
	let shells = [];
	let sparks = [];
	let wait = 0.2;
	const pick = (from, to) => from + Math.random() * (to - from);
	const reach = () => Math.min(size.width * 0.34, size.height * 0.32, 240);

	// Nổ ở chỗ trống: màn hẹp là phía trên tên, màn rộng phần lớn ở góc dưới bên phải.
	function aim() {
		if (size.width < 760) return [pick(0.12, 0.9), pick(0.13, 0.3)];
		return Math.random() < 0.7 ? [pick(0.5, 0.94), pick(0.6, 0.78)] : [pick(0.1, 0.9), pick(0.1, 0.2)];
	}
	function launch([x, y] = aim()) {
		shells.push({ x: x * size.width, y: size.height * 1.02, goal: y * size.height, sway: pick(-14, 14), trail: [] });
	}
	function burst(x, y) {
		const radius = reach() * pick(0.6, 1);
		const kind = Math.random();
		// Mỗi quả một màu, vòng trong hay nhụy có khi khác màu.
		const [main, second] = [inks[Math.floor(Math.random() * inks.length)], inks[Math.floor(Math.random() * inks.length)]];
		// Ba kiểu: cầu tròn, hai vòng lồng nhau, và liễu rủ tắt chậm.
		const count = kind < 0.35 ? 54 : kind < 0.7 ? 60 : 44;
		for (let i = 0; i < count; i++) {
			const angle = (i / count) * Math.PI * 2 * (kind >= 0.35 && kind < 0.7 ? 2 : 1) + pick(-0.05, 0.05);
			const far = kind < 0.35 ? Math.sqrt(pick(0.12, 1)) : kind < 0.7 ? (i < count / 2 ? 1 : 0.52) : pick(0.55, 0.95);
			const speed = far * radius * 2.3;
			sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: (kind < 0.7 ? 1.5 : 2.3) * pick(0.8, 1.15), heavy: kind < 0.7 ? 34 : 62, ink: far < 0.6 ? second : main, trail: [] });
		}
		sparks.push({ x, y, vx: 0, vy: 0, age: 0, life: 0.34, flash: radius * 0.4, ink: main });
	}
	function move(dt) {
		for (const shell of shells) {
			shell.trail.unshift([shell.x, shell.y]);
			shell.trail.length = Math.min(shell.trail.length, 9);
			shell.y -= Math.max(90, (shell.y - shell.goal) * 2.6) * dt;
			shell.x += shell.sway * dt;
			if (shell.y <= shell.goal + 6) {
				burst(shell.x, shell.y);
				shell.done = true;
			}
		}
		shells = shells.filter((shell) => !shell.done);
		const drag = Math.exp(-dt * 2.3);
		for (const spark of sparks) {
			spark.age += dt;
			if (spark.flash) continue;
			spark.trail.unshift([spark.x, spark.y]);
			spark.trail.length = Math.min(spark.trail.length, spark.heavy > 40 ? 22 : 13);
			spark.vx *= drag;
			spark.vy = spark.vy * drag + spark.heavy * dt;
			spark.x += spark.vx * dt;
			spark.y += spark.vy * dt;
		}
		sparks = sparks.filter((spark) => spark.age < spark.life);
	}
	function draw() {
		const dark = isDark();
		context.setTransform(scale, 0, 0, scale, 0, 0);
		context.clearRect(0, 0, size.width, size.height);
		context.lineCap = 'round';
		context.globalCompositeOperation = dark ? 'lighter' : 'source-over'; // tia chồng lên nhau thì rực hơn
		const tail = (trail, x, y, alpha, width, ink) => {
			if (!trail.length || alpha < 0.02) return;
			const [endX, endY] = trail[trail.length - 1];
			const middle = trail[trail.length >> 1];
			const fade = context.createLinearGradient(x, y, endX, endY);
			fade.addColorStop(0, `rgb(${ink} / ${alpha.toFixed(3)})`);
			fade.addColorStop(1, `rgb(${ink} / 0)`);
			context.strokeStyle = fade;
			context.lineWidth = width;
			context.beginPath();
			context.moveTo(x, y);
			context.quadraticCurveTo(...middle, endX, endY);
			context.stroke();
			// Quầng sáng quanh tia.
			context.globalAlpha = 0.22;
			context.lineWidth = width * 3.6;
			context.stroke();
			context.globalAlpha = 1;
		};
		for (const shell of shells) tail(shell.trail, shell.x, shell.y, 0.8 * dim(shell), 2, inks[0][1]);
		for (const spark of sparks) {
			const old = spark.age / spark.life;
			// Nền tối thì đầu tia gần trắng, nền sáng thì đậm hơn cho rõ.
			const [head, ink] = dark ? spark.ink : [spark.ink[2], spark.ink[1]];
			if (spark.flash) {
				const glow = context.createRadialGradient(spark.x, spark.y, 0, spark.x, spark.y, spark.flash);
				glow.addColorStop(0, `rgb(${ink} / ${((1 - old) * (dark ? 0.7 : 0.4)).toFixed(3)})`);
				glow.addColorStop(1, `rgb(${ink} / 0)`);
				context.fillStyle = glow;
				context.fillRect(spark.x - spark.flash, spark.y - spark.flash, spark.flash * 2, spark.flash * 2);
				continue;
			}
			const alpha = (1 - old ** 2.4) * dim(spark) * (old > 0.6 ? pick(0.6, 1) : 1);
			tail(spark.trail, spark.x, spark.y, alpha, 2.5, ink);
			context.fillStyle = `rgb(${head} / ${alpha.toFixed(3)})`;
			context.beginPath();
			context.arc(spark.x, spark.y, 2.7 * (1 - old * 0.5), 0, 6.3);
			context.fill();
		}
	}
	return {
		resize(next) {
			size = next;
			canvas.width = size.width * scale;
			canvas.height = size.height * scale;
		},
		step(dt, rich) {
			wait -= dt;
			if (wait <= 0) {
				launch();
				if (rich && Math.random() < 0.4) launch();
				wait = rich ? pick(0.7, 1.7) : pick(1.8, 3.4);
			}
			move(dt);
			draw();
		},
		// Chạm vào đâu thì nổ ở đó.
		fire: (x, y) => shells.length < 2 && sparks.length < 180 && launch([x / size.width, y / size.height]),
		// Đúng 0 giờ năm mới: cả loạt cùng lên.
		volley() {
			burst(size.width / 2, size.height * 0.45);
			for (let i = 0; i < 7; i++) launch([(i + 0.5) / 7, size.width < 760 ? pick(0.12, 0.3) : i % 2 ? pick(0.1, 0.24) : pick(0.56, 0.74)]);
		},
		clear() {
			shells = [];
			sparks = [];
			draw();
		},
		// Giảm chuyển động: vài chùm đứng yên.
		still() {
			shells = [];
			sparks = [];
			for (const [x, y] of (size.width < 760 ? [[0.2, 0.24], [0.52, 0.16], [0.84, 0.26]] : [[0.58, 0.74], [0.76, 0.62], [0.92, 0.76]])) burst(size.width * x, size.height * y);
			sparks = sparks.filter((spark) => !spark.flash);
			for (let i = 0; i < 26; i++) move(1 / 60);
			draw();
		}
	};
}
