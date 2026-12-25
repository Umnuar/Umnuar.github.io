import { opaque } from './theme.js';
import { make } from './art.js';
import { gradientsFor } from './colors.js';
import { WEAR, drift } from './outfits.js';
import { onSeason, seasonNow } from './season.js';

// Đồ trang trí ở khung ảnh dự án, mỗi khung một món nhỏ vì chữ tên ở đầu trang đã mặc đủ bộ.
// Mỗi món: [tên, ở đâu dọc mép trên (0 đến 1), cỡ, góc nghiêng]; tên có màu là hình trong art.js.
const flag = ['flag', 0.97, 0.62, 5];
const bow = ['bow', 0.98, 0.62, 12];
const TRIMS = {
	xuan: ['butterfly', 0.96, 0.6, 10],
	ha: ['coconut', 0.95, 0.66, 5],
	thu: ['leaves', 0.97, 0.8, 8],
	noel: ['bauble:red', 1, 0.66, 0],
	nammoi: ['party', 0.96, 0.5, 12],
	tet: ['lantern:red', 1, 0.9, 0],
	phunu83: bow,
	gioto: ['feathers', 0.95, 0.7, 8],
	thongnhat: flag,
	thieunhi: ['balloons', 0.96, 0.62, 5],
	vulan: ['rosepin', 0.98, 0.7, 10],
	quockhanh: flag,
	trungthu: ['starlamp:red', 1, 0.95, 0],
	phunu2010: bow,
	nhagiao: ['pencil', 0.97, 0.56, 8]
};
const SNOWY = ['dong', 'noel'];
// Tuyết đọng thành hai mảng ở hai đầu mép trên.
const snow = () => {
	const patch = (from, to, seed) => drift(Array.from({ length: 60 }, (_, i) => [from + ((to - from) * i) / 59, 30]), 420, seed);
	return `<svg class="drifts" viewBox="0 0 1000 60" preserveAspectRatio="none" fill="none" stroke-linejoin="round">${patch(18, 330, 1)}${patch(640, 984, 3)}</svg>`;
};
const frames = document.querySelectorAll('.shot > .frame');
if (frames.length && !opaque.matches) {
	const trims = [...frames].map((frame) => {
		const trim = document.createElement('div');
		trim.className = 'trim';
		trim.setAttribute('aria-hidden', 'true');
		frame.after(trim);
		return trim;
	});
	const draw = () => {
		const key = seasonNow();
		trims.forEach((trim, index) => {
			if (!key) return trim.replaceChildren();
			const mirrored = index % 2 === 1; // hai dự án đặt đồ ngược bên nhau
			const [name, across, size, angle] = TRIMS[key] ?? [];
			const x = mirrored ? 1 - across : across;
			const piece = name ? `<svg class="piece" viewBox="-50 -50 100 100" style="left: ${(x * 100).toFixed(1)}%" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(${mirrored ? -angle : angle}) scale(${size})">${name.includes(':') ? `<g class="hang">${make(name)}</g>` : WEAR[name]}</g></svg>` : ''; // mùa đông thường chỉ có tuyết
			const markup = ((SNOWY.includes(key) ? snow() : '') + piece).replaceAll('ID', `trim-${index}`);
			trim.innerHTML = `${markup}<svg width="0" height="0"><defs>${gradientsFor(markup)}</defs></svg>`;
		});
	};
	draw();
	onSeason(draw);
}
