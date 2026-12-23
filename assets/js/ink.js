import { density, isDark } from './theme.js';
import { gradientsFor } from './colors.js';

// Bản chép của một hình SVG, để thấu kính cũng nhìn thấy nó. place là khung chứa, over là phần hình lòi ra trên và dưới khung (px).
export async function inkCopy(element, place = element, over = 0) {
	const svg = element.querySelector('svg');
	const box = { x: place.offsetLeft, y: place.offsetTop - over, width: place.offsetWidth, height: place.offsetHeight + over * 2 };
	if (!svg || !box.width) return null;
	const dark = isDark();
	const scale = Math.min(density, Math.sqrt(3e6 / (box.width * box.height)));
	const [width, height] = [Math.round(box.width * scale), Math.round(box.height * scale)];
	const view = over ? `0 ${-over} ${box.width} ${box.height}` : svg.getAttribute('viewBox');
	const image = new Image();
	const inside = `<defs>${gradientsFor(svg.innerHTML)}</defs>${svg.innerHTML}`.replaceAll('var(--deep)', dark ? '#c4c4c4' : '#262626').replaceAll('var(--dim)', dark ? '#1c1c1c' : '#4a4a4a');
	image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${view}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`)}`;
	try {
		await image.decode();
	} catch {
		return null;
	}
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	canvas.getContext('2d').drawImage(image, 0, 0, width, height);
	let grey = null;
	return { canvas, ...box, mono: () => (grey ??= darkness(canvas, dark)) };
}
// Thấu kính vẽ bằng CPU chỉ biết độ đậm của mực, nên màu được đổi ra độ đậm.
function darkness(source, dark) {
	const canvas = document.createElement('canvas');
	canvas.width = source.width;
	canvas.height = source.height;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.fillStyle = dark ? '#000' : '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(source, 0, 0);
	const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
	const { data } = pixels;
	for (let i = 0; i < data.length; i += 4) {
		const light = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
		data[i + 3] = dark ? light : 255 - light;
		data[i] = data[i + 1] = data[i + 2] = 0;
	}
	context.putImageData(pixels, 0, 0);
	return canvas;
}
