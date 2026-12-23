import { gradientsFor } from './colors.js';
import { OUTFITS, WEAR } from './outfits.js';
import { onSeason, seasonNow } from './season.js';

// Biểu tượng trên tab trình duyệt: chữ U đội món đồ của mùa hoặc ngày lễ đang diễn ra.
const icons = [...document.querySelectorAll('link[rel="icon"]')];
const plain = icons.map(({ href, type }) => ({ href, type }));
const drawing = plain.find(({ type }) => type === 'image/svg+xml')?.href;
const TALL = ['santa', 'beanie', 'party', 'feathers', 'ears', 'whirligig']; // mũ cao thì thu nhỏ cho lọt khung
let base = null;
let round = 0;
const set = (index, { href, type }) => Object.assign(icons[index], { href, type });
async function draw() {
	const turn = ++round;
	const key = seasonNow();
	if (!key) return plain.forEach((one, index) => set(index, one));
	try {
		base ??= (await (await fetch(drawing)).text()).replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
		const { wear, snow } = OUTFITS[key];
		const spot = key === 'vulan' ? 'translate(52 27) scale(0.42)' : `translate(33 ${snow ? 26 : 27}) rotate(-6) scale(${TALL.includes(wear[0][0]) ? 0.29 : 0.38})`; // bông hồng cài ở góc, đồ khác đội lên đầu
		const hat = `<g transform="${spot}">${WEAR[wear[0][0]]}</g>`.replaceAll('ID', 'tab-0');
		const image = new Image();
		image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><defs>${gradientsFor(hat)}</defs><g transform="translate(9 18) scale(0.72)">${base}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">${hat}</g></svg>`)}`;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 128;
		canvas.getContext('2d').drawImage(image, 0, 0, 128, 128);
		if (turn !== round) return;
		const href = canvas.toDataURL('image/png');
		icons.forEach((_, index) => set(index, { href, type: 'image/png' }));
	} catch {
		// Không vẽ được thì giữ biểu tượng cũ.
	}
}
if (drawing) {
	draw();
	onSeason(draw);
}
