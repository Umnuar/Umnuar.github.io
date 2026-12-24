import { gradientsFor } from './colors.js';
import { inkCopy } from './ink.js';
import { onTheme, opaque } from './theme.js';
import { onSeason, seasonNow } from './season.js';
import { dressUp } from './outfits.js';
import { onSettle, settled } from './pile.js';

// Mặc đồ cho cái tên: một mặt phẳng nằm sát mặt trước khối chữ 3D, xoay theo khối chữ.
// changed() được gọi khi bản chép cho thấu kính đổi.
export function dressName(hero, changed) {
	const name = hero.querySelector('h1');
	if (opaque.matches) return null;
	const box = document.createElement('div');
	box.className = 'dress';
	box.setAttribute('aria-hidden', 'true');
	const plane = document.createElement('div');
	box.append(plane);
	hero.insertBefore(box, hero.querySelector('.lens'));
	let copy = null;
	let round = 0;

	// Khung trùng với khung của khối chữ 3D trong letters.js.
	function place() {
		const [area, text] = [hero, name].map((element) => element.getBoundingClientRect());
		const spare = text.height * 0.16;
		box.style.top = `${text.top - area.top - spare}px`;
		box.style.height = `${text.height + spare * 2}px`;
	}
	// Từng chữ nằm ở đâu, và những đoạn đỉnh chữ đủ phẳng để tuyết đọng.
	function measure() {
		const area = box.getBoundingClientRect();
		const style = getComputedStyle(name);
		const em = parseFloat(style.fontSize);
		const text = name.firstChild;
		const canvas = document.createElement('canvas');
		const scale = 640 / area.width;
		canvas.width = 640;
		canvas.height = Math.ceil(area.height * scale);
		const context = canvas.getContext('2d', { willReadFrequently: true });
		context.scale(scale, scale);
		context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		const range = document.createRange();
		const runs = [];
		const glyphs = [...text.data].map((letter, i) => {
			range.setStart(text, i);
			range.setEnd(text, i + 1);
			const place = range.getBoundingClientRect();
			const ink = context.measureText(letter);
			const [x, base] = [place.left - area.left, place.top - area.top + ink.fontBoundingBoxAscent];
			context.clearRect(0, 0, area.width, area.height);
			context.fillText(letter, x, base);
			for (const run of crests(context.getImageData(0, 0, canvas.width, canvas.height), scale, em)) runs.push(Object.assign(run, { letter: i }));
			return { left: x - ink.actualBoundingBoxLeft, right: x + ink.actualBoundingBoxRight, top: base - ink.actualBoundingBoxAscent };
		});
		return { em, glyphs, runs };
	}
	function crests({ data, width, height }, scale, em) {
		const found = [];
		let run = [];
		const close = () => {
			if (run.length > em * scale * 0.07) found.push(run.map(([x, y]) => [x / scale, y / scale]));
			run = [];
		};
		for (let x = 0; x < width; x++) {
			let y = 0;
			while (y < height && data[(y * width + x) * 4 + 3] < 128) y++;
			if (y === height || y > height * 0.62 || (run.length && Math.abs(y - run[run.length - 1][1]) > 2.5)) close();
			if (y < height && y <= height * 0.62) run.push([x + 0.5, y]);
		}
		close();
		return found;
	}
	async function draw(worn = false) {
		const turn = ++round;
		const key = seasonNow();
		place();
		const [width, height] = [box.offsetWidth, box.offsetHeight];
		if (!key || !width) {
			plane.replaceChildren();
			copy = null;
			return changed();
		}
		const shape = measure();
		settled.shape = { ...shape, top: box.offsetTop, height: box.offsetHeight };
		const markup = dressUp(key, shape, settled.of).replaceAll('ID', 'dress-0');
		plane.classList.toggle('worn', worn);
		plane.innerHTML = `<svg viewBox="0 0 ${width} ${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">${markup}</svg><svg><defs>${gradientsFor(markup)}</defs></svg>`;
		const next = await inkCopy(plane, box, Math.round(shape.em * 0.5));
		if (turn !== round) return;
		copy = next;
		changed();
	}
	document.fonts.ready.then(() => {
		draw();
		onSeason(() => draw());
		// Đọng thêm thì đồ đang mặc cứ để yên, không đội lại từ đầu.
		onSettle(() => draw(true));
		onTheme(() => draw());
		let size = '';
		new ResizeObserver(() => {
			const now = `${hero.offsetWidth} ${name.offsetTop} ${name.offsetHeight}`;
			if (now === size) return;
			if (size) draw();
			size = now;
		}).observe(hero);
	});
	return {
		copy: () => copy,
		// Xoay theo khối chữ; không có khối chữ 3D thì nằm phẳng trên chữ thường.
		follow(letters) {
			if (letters?.staged) return;
			if (!letters?.active) return plane.style.removeProperty('transform');
			const { turn, eye, depth } = letters.pose();
			// Trục y của khối chữ hướng lên, của trang hướng xuống.
			const [a, b, c, , e, f, g, h, i] = turn;
			box.style.perspective = `${eye}px`;
			plane.style.transform = `matrix3d(${[a, -b, c, 0, 0, e, -f, 0, g, -h, i, 0, 0, 0, 0, 1].map((value) => value.toFixed(5)).join()}) translateZ(${depth.toFixed(1)}px)`;
		}
	};
}
