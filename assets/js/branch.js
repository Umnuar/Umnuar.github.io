import { make } from './art.js';
import { tint } from './colors.js';

// Một cành cây kính đi qua bốn mùa: xuân nở hoa, hạ đầy lá đọng mưa, thu còn vài lá, đông phủ tuyết.
// Ngày lễ thì treo thêm lồng đèn, đèn ông sao hay quả cầu Giáng sinh (looks.js).
// Vẽ trong khung 640 × 300, gốc cành ở mép phải.
export const BRANCH = { width: 640, height: 300 };
// Mỗi nhánh: bốn điểm của đường cong, rồi bề dày ở gốc và ở ngọn.
const LIMBS = [
	[[660, 38], [560, 44], [470, 104], [350, 118], 15, 9],
	[[350, 118], [250, 130], [160, 150], [64, 214], 9, 2.5],
	[[500, 80], [462, 46], [410, 26], [346, 24], 7, 2],
	[[418, 108], [396, 150], [360, 192], [300, 222], 7, 2],
	[[268, 130], [226, 98], [184, 84], [128, 86], 5.5, 2],
	[[196, 152], [188, 190], [160, 226], [124, 252], 5, 2],
	[[572, 54], [552, 104], [520, 150], [470, 178], 7, 2]
];
const at = ([a, b, c, d], t) => [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]);
const heading = (limb, t) => {
	const [p, q] = [at(limb, Math.max(0, t - 0.02)), at(limb, Math.min(1, t + 0.02))];
	return Math.atan2(q[1] - p[1], q[0] - p[0]);
};
const n = (value) => value.toFixed(1);
const thick = (limb, t) => limb[4] + (limb[5] - limb[4]) * t;
// Viền của một nhánh thon dần.
function outline(limb) {
	const sides = [[], []];
	for (let i = 0; i <= 16; i++) {
		const [x, y] = at(limb, i / 16);
		const angle = heading(limb, i / 16);
		const half = thick(limb, i / 16) / 2;
		sides[0].push(`${n(x - Math.sin(angle) * half)} ${n(y + Math.cos(angle) * half)}`);
		sides[1].unshift(`${n(x + Math.sin(angle) * half)} ${n(y - Math.cos(angle) * half)}`);
	}
	return `M${sides.flat().join('L')}Z`;
}
// Tuyết chất trên lưng cành: đáy theo cành, mặt trên nhấp nhô, cành càng dốc tuyết càng mỏng.
function snow(limb, from, to, seed) {
	const top = [];
	const under = [];
	for (let i = 0; i <= 40; i++) {
		const t = from + ((to - from) * i) / 40;
		const [x, y] = at(limb, t);
		const level = Math.abs(Math.cos(heading(limb, t)));
		const ends = Math.sqrt(Math.max(0, 1 - (i / 20 - 1) ** 4));
		const swell = 1 + 0.28 * Math.sin(i * 0.55 + seed) + 0.14 * Math.sin(i * 1.2 + seed * 2);
		const pile = (6 + limb[4] * 0.75) * (1 - t * 0.35) * (0.35 + 0.65 * level) * ends * swell;
		top.push(`${n(x)} ${n(y - thick(limb, t) * 0.4 - pile)}`);
		under.unshift(`${n(x)} ${n(y - thick(limb, t) * 0.4 + 2.5 * ends)}`);
	}
	return `M${top.concat(under).join('L')}Z`;
}
// Ngẫu nhiên nhưng lần nào cũng như nhau, để cành cây không đổi dáng mỗi lần mở trang.
const seeded = (seed) => () => {
	seed = (seed * 16807) % 2147483647;
	return seed / 2147483647;
};

// Lá kim mọc hai bên, ngả về phía ngọn cành.
function needles(limb, random) {
	const strokes = [];
	const count = Math.round(Math.hypot(limb[3][0] - limb[0][0], limb[3][1] - limb[0][1]) / 3.4);
	for (let i = 0; i <= count; i++) {
		const t = i / count;
		const [x, y] = at(limb, t);
		for (const side of [-1, 1]) {
			const angle = heading(limb, t) + side * (0.5 + random() * 0.45);
			const length = (17 + random() * 9) * (1 - t * 0.3);
			strokes.push(`M${n(x)} ${n(y)}l${n(Math.cos(angle) * length)} ${n(Math.sin(angle) * length)}`);
		}
	}
	return strokes.join('');
}

// tree: steps: số hoa lá trên mỗi nhánh; bloom: các loại hoa; bud: nụ; leaves: các loại lá (droop: lá rũ, dew: đọng mưa); needles: lá thông; snow: phủ tuyết; lamps: đồ treo [hình, nhánh, vị trí, cỡ].
export function drawBranch(tree) {
	const { steps, bloom = [], leaves = [], droop = false, lamps = [] } = tree;
	const random = seeded(77);
	const wood = tint('wood', LIMBS.map((limb) => `<path d="${outline(limb)}" fill="url(#ID-wood)" stroke="var(--deep)" stroke-width="1" /><path d="M${Array.from({ length: 13 }, (_, i) => at(limb, i / 12)).map(([x, y], i) => `${n(x)} ${n(y - thick(limb, i / 12) * 0.2)}`).join('L')}" stroke="var(--lit)" stroke-width="1.6" opacity="0.85" />`).join(''));
	let back = '';
	let front = '';
	const put = (shape, x, y, angle, scale, base = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${scale.toFixed(2)}) translate(0 ${-base})">${make(shape)}</g>`;
	LIMBS.forEach((limb, index) => {
		for (let i = 0; i < steps; i++) {
			const t = Math.min(1, (index ? 0.3 : 0.45) + ((i + 0.3 + random() * 0.6) / steps) * (index ? 0.72 : 0.55));
			const [x, y] = at(limb, t);
			const along = (heading(limb, t) * 180) / Math.PI + 90;
			const side = i % 2 ? 1 : -1;
			if (bloom.length && !(leaves.length && i % 2)) {
				const away = (random() - 0.5) * 26;
				const piece = put(random() < 0.2 ? tree.bud : bloom[i % bloom.length], x + away * 0.4, y + away, random() * 360, 0.3 + random() * 0.26);
				if (random() < 0.4) back += piece;
				else front += piece;
			} else {
				const angle = droop ? 180 + side * (14 + random() * 26) : along + side * (28 + random() * 40);
				const piece = put(leaves[(i + index) % leaves.length], x, y, angle, 0.5 + random() * 0.32, 47);
				if (random() < 0.45) back += piece;
				else front += piece;
			}
		}
		if (tree.dew && index % 2) {
			const [x, y] = at(limb, 0.97);
			front += put('drop:water', x, y + 12, 0, 0.17) + put('drop:water', x + 26, y + 2, 0, 0.12);
		}
		if (tree.needles) {
			const strokes = needles(limb, random);
			front += tint('green', `<path d="${strokes}" stroke="var(--deep)" stroke-width="2" /><path d="${strokes}" stroke="var(--main)" stroke-width="0.8" transform="translate(-0.6 -0.6)" />`);
		}
		if (tree.snow) {
			for (const [from, to] of index ? [[0.04, 0.96]] : [[0, 0.56], [0.62, 1]]) front += tint('ice', `<path d="${snow(limb, from, to, index * 1.7 + from * 9)}" fill="url(#ID-snow)" stroke="var(--deep)" stroke-width="1.2" stroke-opacity="0.6" />`);
		}
	});
	// Đèn treo trên cành, mỗi chiếc đung đưa một nhịp.
	lamps.forEach(([shape, limb, t, scale], index) => {
		const [x, y] = at(LIMBS[limb], t);
		front += `<g transform="translate(${n(x)} ${n(y)}) scale(${scale})"><g class="hang" style="animation-delay: ${-index * 1.3}s">${make(shape)}</g></g>`;
	});
	return back + wood + front;
}
