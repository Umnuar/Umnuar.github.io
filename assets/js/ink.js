import { density, isDark } from './theme.js';
import { GRADIENTS } from './art.js';

// Thấu kính chỉ biết độ đậm của mực, nên hình SVG được chép thành ảnh rồi đổi màu ra độ đậm.
export async function inkCopy(element, id) {
	const svg = element.querySelector('svg');
	const box = { x: element.offsetLeft, y: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight };
	if (!svg || !box.width) return null;
	const dark = isDark();
	const [width, height] = [Math.round(box.width * density), Math.round(box.height * density)];
	const image = new Image();
	const inside = `<defs>${GRADIENTS.replaceAll('ID', id)}</defs>${svg.innerHTML}`.replaceAll('var(--deep)', dark ? '#c4c4c4' : '#262626').replaceAll('var(--dim)', dark ? '#1c1c1c' : '#4a4a4a');
	image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${svg.getAttribute('viewBox')}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`)}`;
	try {
		await image.decode();
	} catch {
		return null;
	}
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.fillStyle = dark ? '#000' : '#fff';
	context.fillRect(0, 0, width, height);
	context.drawImage(image, 0, 0, width, height);
	const pixels = context.getImageData(0, 0, width, height);
	const { data } = pixels;
	for (let i = 0; i < data.length; i += 4) {
		data[i + 3] = dark ? data[i] : 255 - data[i];
		data[i] = data[i + 1] = data[i + 2] = 0;
	}
	context.putImageData(pixels, 0, 0);
	return { canvas, ...box };
}
