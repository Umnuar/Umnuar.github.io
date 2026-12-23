// Màu của phần trang trí: [sáng, chính, đậm]. Chữ, thanh kính và khối tên vẫn trắng đen, chỉ chi tiết trang trí có màu.
export const COLORS = {
	pink: ['#ffe6ee', '#ff9fbd', '#d65583'],
	lotus: ['#ffe4f0', '#f67fb1', '#bf3a7b'],
	red: ['#ff9d8f', '#e2353a', '#96121f'],
	orange: ['#ffd79a', '#f08a30', '#ad4d12'],
	rust: ['#ffb890', '#cc4a25', '#842710'],
	gold: ['#fff0b0', '#f5b81c', '#b07405'],
	yellow: ['#fff8c0', '#ffd63f', '#cc8f06'],
	green: ['#cdeeb0', '#66b556', '#2b7238'],
	water: ['#e3f6ff', '#66c0ef', '#2781bb'],
	ice: ['#f0faff', '#a4d9f8', '#559fd0'],
	blue: ['#cfe3ff', '#4c92fb', '#1c57bb'],
	violet: ['#eadcff', '#a47cf0', '#683dbd'],
	bronze: ['#ffe6b0', '#c2833a', '#55300d'],
	wood: ['#c79f78', '#87603f', '#523520'],
	ivory: ['#ffffff', '#f8ecd4', '#a98b5c']
};
// Tô màu cho một hình: --lit, --main, --deep là ba sắc của màu đó, gradient cũng lấy bản cùng màu. Phần đã tô rồi thì giữ nguyên.
export function tint(color, svg) {
	const [lit, main, deep] = COLORS[color];
	return svg.replace(/url\(#ID-([a-z]+)\)/g, `url(#ID-$1-${color})`).replaceAll('var(--lit)', lit).replaceAll('var(--main)', main).replaceAll('var(--deep)', deep);
}
const stops = (...list) => list.map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}" />`).join('');
const linear = (x2, y2) => (id, inside) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${inside}</linearGradient>`;
const radial = (place) => (id, inside) => `<radialGradient id="${id}" ${place}>${inside}</radialGradient>`;
const KINDS = {
	body: [linear(0.5, 1), (lit, main, deep) => stops([0, lit, 0.98], [0.5, main, 0.9], [1, deep, 0.95])],
	paper: [linear(0.4, 1), (lit, main) => stops([0, lit], [0.55, main], [1, main, 0.85])],
	light: [linear(0, 1), (lit, main) => stops([0, lit], [1, main])],
	dark: [linear(0, 1), (lit, main, deep) => stops([0, main], [1, deep])],
	drum: [radial(''), (lit, main, deep) => stops([0, lit], [0.3, main], [0.55, '#e0b46c'], [0.84, main], [1, deep])],
	glow: [radial(''), (lit, main) => stops([0, main, 0.5], [1, main, 0])],
	drop: [radial('cx="0.56" cy="0.6" r="0.6"'), (lit, main, deep) => stops([0, '#fff', 0.55], [0.55, main, 0.22], [1, deep, 0.7])],
	lamp: [radial('cx="0.42" cy="0.36" r="0.75"'), (lit, main, deep) => stops([0, lit], [0.45, main], [1, deep])],
	lit: [radial('cx="0.5" cy="0.55" r="0.62"'), (lit, main, deep) => stops([0, '#fff6c2'], [0.3, '#ffd86a'], [0.62, main], [1, deep])],
	wood: [linear(0, 1), (lit, main, deep) => stops([0, main], [1, deep])],
	snow: [linear(0, 1), (lit, main) => stops([0, '#fff'], [0.5, lit], [1, main])]
};
// Các gradient mà đoạn hình này dùng tới, trừ những cái đã có trong known.
export function gradientsFor(markup, known = new Set()) {
	let out = '';
	for (const [, prefix, kind, color] of markup.matchAll(/url\(#(.+?)-([a-z]+)-([a-z]+)\)/g)) {
		const id = `${prefix}-${kind}-${color}`;
		if (known.has(id)) continue;
		known.add(id);
		const [shape, paint] = KINDS[kind];
		out += shape(id, paint(...COLORS[color]));
	}
	return out;
}
