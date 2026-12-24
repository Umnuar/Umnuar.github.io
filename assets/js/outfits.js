import { make } from './art.js';
import { tint } from './colors.js';
import { LOOKS } from './looks.js';

// Đồ cho cái tên mặc theo mùa và ngày lễ. Mỗi món vẽ quanh gốc (0, 0) là chỗ chạm đỉnh chữ, 100 đơn vị gần bằng bề ngang chữ “n”.
const n = (value) => value.toFixed(1);
const row = (count, draw) => Array.from({ length: count }, (_, i) => draw(i, count > 1 ? i / (count - 1) : 0.5)).join('');
const fluff = (from, to, y, r, count) => tint('ice', `<path d="M${from} ${y}H${to}" stroke="var(--main)" stroke-width="${r * 1.5}" />` + row(count, (i, t) => `<circle cx="${n(from + (to - from) * t)}" cy="${n(y + (i % 2 ? 2 : -2))}" r="${r}" fill="url(#ID-snow)" stroke="var(--main)" stroke-width="1" />`) + `<path d="M${from} ${y}H${to}" stroke="#fff" stroke-width="${r * 1.2}" />`);
const wire = '<path d="M0 0V16" stroke="#8b6242" stroke-width="2" />';

export const WEAR = {
	santa: tint('red', '<path d="M-46 -4C-46 -52 -14 -98 28 -92C62 -87 82 -58 80 -26C70 -46 56 -54 44 -48C50 -34 50 -18 47 -4Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" /><path d="M44 -48C38 -62 26 -72 12 -76M30 -8C32 -26 28 -40 18 -52" stroke="var(--deep)" stroke-width="1.8" opacity="0.6" /><path d="M-34 -22C-32 -48 -14 -74 10 -82" stroke="#fff" stroke-width="4" opacity="0.6" />') + tint('ice', '<circle cx="80" cy="-20" r="14" fill="url(#ID-snow)" stroke="var(--main)" stroke-width="1.4" /><path d="M72 -24A10 10 0 0 1 80 -30" stroke="#fff" stroke-width="3" />') + fluff(-46, 47, 0, 11, 9),
	cane: '<path d="M0 6V-62C0 -92 42 -92 42 -62V-52" stroke="#96121f" stroke-width="17" /><path d="M0 6V-62C0 -92 42 -92 42 -62V-52" stroke="#fff" stroke-width="14" /><path d="M0 6V-62C0 -92 42 -92 42 -62V-52" stroke="#e2353a" stroke-width="14" stroke-dasharray="11 13" stroke-linecap="butt" /><path d="M-4 0V-62" stroke="#fff" stroke-width="2.4" opacity="0.7" />',
	party: tint('violet', '<path d="M-38 4L0 -98L38 4C20 14 -20 14 -38 4Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.8" />') + tint('gold', '<path d="M-28 -22C-10 -14 12 -14 28 -22L23 -35C10 -28 -10 -28 -23 -35ZM-17 -52C-6 -47 6 -47 17 -52L12 -65C5 -62 -5 -62 -12 -65Z" fill="url(#ID-light)" />') + [[-18, -5, 'red'], [4, -2, 'yellow'], [22, -6, 'water'], [-6, -40, 'lotus'], [9, -42, 'green'], [0, -74, 'red']].map(([x, y, color]) => tint(color, `<circle cx="${x}" cy="${y}" r="4" fill="var(--main)" />`)).join('') + '<path d="M-26 -6L-3 -80" stroke="#fff" stroke-width="3" opacity="0.6" />' + tint('lotus', row(9, (i, t) => `<circle cx="${n(-38 + 76 * t)}" cy="${n(4 + 7 * Math.sin(Math.PI * t))}" r="7" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="0.8" />`)) + `<g transform="translate(0 -102) scale(0.4)">${make('gem:gold')}</g>`,
	// Khăn đóng.
	turban: tint('red', '<ellipse cy="-40" rx="42" ry="13" fill="var(--deep)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-54 2C-60 -18 -54 -38 -42 -42C-30 -30 30 -30 42 -42C54 -38 60 -18 54 2C34 17 -34 17 -54 2Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" />') + tint('gold', '<path d="M-56 -8C-34 7 34 7 56 -8M-57 -18C-34 -3 34 -3 57 -18M-54 -29C-32 -14 32 -14 54 -29M-49 -38C-30 -25 30 -25 49 -38" stroke="var(--main)" stroke-width="2.4" /><circle cy="-13" r="13" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.4" />') + tint('red', '<circle cy="-13" r="6" fill="url(#ID-lamp)" stroke="var(--deep)" />') + '<path d="M-46 -10C-48 -20 -46 -28 -42 -34" stroke="#fff" stroke-width="3" opacity="0.6" />',
	crackers: `<g class="hang">${tint('gold', '<path d="M0 0V128" stroke="var(--deep)" stroke-width="2" />')}${row(7, (i) => [-1, 1].map((side) => `<g transform="translate(${side * 2} ${14 + i * 14 + (side > 0 ? 7 : 0)}) rotate(${side * -58})">${tint('red', '<rect x="-5.5" y="0" width="11" height="25" rx="3" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.2" />')}<path d="M-5 5H5M-5 20H5" stroke="#f5b81c" stroke-width="2.6" stroke-linecap="butt" /></g>`).join(''))}${tint('gold', '<path d="M-6 128C-8 140 -4 144 -8 156M0 128V160M6 128C8 140 4 144 8 156" stroke="var(--main)" stroke-width="2.6" /><circle cy="126" r="6" fill="url(#ID-lamp)" stroke="var(--deep)" />')}</g>`,
	lixi: `<g class="hang">${wire}${tint('red', '<rect x="-20" y="16" width="40" height="60" rx="4" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-20 20L0 36L20 20" stroke="var(--deep)" stroke-width="1.6" />')}${tint('gold', '<circle cy="50" r="11" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.2" /><path d="M-3.5 46.5H3.5V53.5H-3.5Z" fill="var(--deep)" /><path d="M-16 71H16" stroke="var(--main)" stroke-width="2" />')}</g>`,
	flowers: `${row(8, (i, t) => `<g transform="translate(${n(-54 + 108 * t)} ${n(2 - 22 * Math.sin(Math.PI * t))}) rotate(${n(-80 + 160 * t)}) scale(0.4) translate(0 -34)">${make('leaf:green')}</g>`)}${row(7, (i, t) => `<g transform="translate(${n(-50 + 100 * t)} ${n(4 - 20 * Math.sin(Math.PI * t))}) scale(${i % 2 ? 0.25 : 0.33})">${make(['rose:red', 'blossom:pink', 'rose:lotus', 'mai:yellow'][i % 4])}</g>`)}`,
	bow: tint('red', '<path d="M0 0C-22 -22 -50 -22 -50 -4C-50 16 -22 18 0 0C22 -22 50 -22 50 -4C50 16 22 18 0 0ZM-3 4L-26 42L-15 38L-10 49L2 8M3 4L28 40L17 38L13 49L-1 8" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.8" /><circle r="8" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-40 -8C-34 -14 -24 -12 -16 -6M16 -10C24 -16 34 -16 40 -10" stroke="#fff" stroke-width="2.4" opacity="0.7" />'),
	// Mũ lông chim của người Việt cổ, như hình khắc trên trống đồng.
	feathers: `${row(9, (i, t) => { const angle = -64 + 128 * t; return `<g transform="translate(${n(angle * 0.42)} ${n(-6)}) rotate(${n(angle)}) scale(0.56 ${n(0.98 - Math.abs(angle) / 300)}) translate(0 -46)">${make(['leaf:rust', 'leaf:gold', 'leaf:green'][Math.abs(i - 4) % 3])}</g>`; })}${tint('bronze', '<path d="M-50 4C-52 -8 -50 -16 -46 -20C-20 -8 20 -8 46 -20C50 -16 52 -8 50 4C30 16 -30 16 -50 4Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" /><path d="M-44 -4L-36 4L-28 -1L-20 7L-10 1L0 9L10 1L20 7L28 -1L36 4L44 -4" stroke="var(--deep)" stroke-width="1.8" />')}<g transform="translate(0 -6) scale(0.3)">${make('gem:gold')}</g>`,
	nonla: tint('ivory', `<path d="M-74 8L-3 -62Q0 -65 3 -62L74 8C44 22 -44 22 -74 8Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2" />${row(6, (i) => { const w = 12 + i * 11; const y = -50 + i * 10.6; return `<path d="M${-w} ${n(y)}Q0 ${n(y + 4 + i * 1.7)} ${w} ${n(y)}" stroke="var(--deep)" stroke-width="1.2" opacity="0.65" />`; })}<path d="M0 -62L-40 15M0 -62L-14 18M0 -62L14 18M0 -62L40 15" stroke="var(--deep)" stroke-width="0.8" opacity="0.4" />`) + '<path d="M-52 -7L-6 -53" stroke="#fff" stroke-width="4" opacity="0.8" />',
	flag: `${tint('wood', '<path d="M0 6V-104" stroke="var(--deep)" stroke-width="5" /><path d="M-0.8 4V-103" stroke="var(--lit)" stroke-width="1.6" />')}<circle cy="-106" r="4.5" fill="#f5b81c" stroke="#b07405" /><g class="wave">${tint('red', '<path d="M2 -102C20 -112 34 -94 52 -100C62 -103 70 -106 78 -104V-54C62 -58 52 -48 36 -50C22 -52 14 -58 2 -52Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" />')}<g transform="translate(39 -77) scale(0.4)">${make('gem:yellow')}</g></g>`,
	whirligig: `${[['red', 'M-46 2C-46 -34 -28 -56 0 -58C-18 -46 -26 -26 -26 8Z'], ['yellow', 'M-26 8C-26 -26 -18 -46 0 -58C0 -40 0 -20 0 10Z'], ['blue', 'M0 10V-58C18 -46 26 -26 26 8Z'], ['green', 'M26 8C26 -26 18 -46 0 -58C28 -56 46 -34 46 2Z']].map(([color, d]) => tint(color, `<path d="${d}" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" />`)).join('')}${tint('red', '<path d="M-50 2C-28 16 28 16 50 2L54 10C30 26 -30 26 -54 10Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" />')}<path d="M-36 -16C-32 -32 -24 -42 -14 -49" stroke="#fff" stroke-width="3.5" opacity="0.7" />${tint('gold', '<path d="M0 -58V-74" stroke="var(--deep)" stroke-width="4" />')}<g transform="translate(0 -76)"><g class="whirl">${tint('orange', '<path d="M0 0C-12 -11 -40 -11 -44 -1C-40 7 -12 7 0 0C12 -9 40 -9 44 1C40 11 12 11 0 0Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" />')}</g><circle r="5" fill="#fff0b0" stroke="#b07405" stroke-width="1.4" /></g>`,
	balloons: `<g class="float"><path d="M0 0C-6 -20 -22 -34 -26 -52M0 0C0 -24 4 -46 4 -72M0 0C8 -18 26 -26 32 -44" stroke="#8b6242" stroke-width="1.6" />${[[-28, -74, 'red'], [34, -66, 'blue'], [4, -98, 'yellow']].map(([x, y, color]) => `<g transform="translate(${x} ${y})">${tint(color, '<path d="M0 24C-20 16 -24 -4 -18 -15C-10 -29 10 -29 18 -15C24 -4 20 16 0 24ZM-4 28L0 23L4 28Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.5" />')}<path d="M-12 -8A15 15 0 0 1 -4 -17" stroke="#fff" stroke-width="3.5" opacity="0.85" /></g>`).join('')}</g>`,
	// Vu Lan: bông hồng cài áo.
	rosepin: `<g transform="rotate(-128) scale(0.44) translate(0 -58)">${make('leaf:green')}</g><g transform="rotate(118) scale(0.4) translate(0 -58)">${make('leaf:green')}</g><path d="M4 14C8 30 6 38 12 50" stroke="#2b7238" stroke-width="4" /><g transform="scale(0.62)">${make('rose:red')}</g>`,
	ears: `${[[-20, -9], [20, 13]].map(([x, angle]) => `<g transform="translate(${x} 0) rotate(${angle})">${tint('ivory', '<path d="M-15 2C-23 -34 -18 -82 0 -98C18 -82 23 -34 15 2Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.8" />')}${tint('pink', '<path d="M-7 -6C-12 -34 -9 -66 0 -80C9 -66 12 -34 7 -6Z" fill="url(#ID-body)" />')}<path d="M-13 -30C-14 -52 -10 -72 -3 -84" stroke="#fff" stroke-width="3" /></g>`).join('')}${tint('lotus', '<path d="M-48 8C-34 -8 34 -8 48 8" stroke="var(--deep)" stroke-width="11" /><path d="M-48 8C-34 -8 34 -8 48 8" stroke="var(--main)" stroke-width="7.5" />')}<g transform="translate(-34 -4) scale(0.22)">${make('blossom:pink')}</g>`,
	mooncake: tint('orange', `<path d="M-38 -24V-4C-38 12 38 12 38 -4V-24Z" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="1.8" />${row(7, (i, t) => `<path d="M${n(-34 + 68 * t)} ${n(-18 + 12 * Math.sin(Math.PI * t))}V${n(-3 + 9 * Math.sin(Math.PI * t))}" stroke="var(--deep)" stroke-width="1.4" />`)}`) + tint('gold', '<ellipse cy="-25" rx="39" ry="17" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" /><ellipse cy="-25" rx="31" ry="12" stroke="var(--deep)" stroke-width="1.4" />') + `<g transform="translate(0 -25) scale(1 0.42)">${tint('gold', Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0 -4C-7 -10 -7 -20 0 -24C7 -20 7 -10 0 -4Z" stroke="var(--deep)" stroke-width="1.8" />`).join(''))}</g>`,
	graduate: tint('blue', '<path d="M-38 -26V2C-24 17 24 17 38 2V-26Z" fill="url(#ID-dark)" stroke="#10336e" stroke-width="1.8" /><path d="M0 -64L70 -37L0 -10L-70 -37Z" fill="url(#ID-dark)" stroke="#10336e" stroke-width="2" /><path d="M-60 -37L0 -60L60 -37" stroke="var(--lit)" stroke-width="2" opacity="0.8" />') + tint('gold', '<circle cy="-38" r="4.5" fill="var(--main)" stroke="var(--deep)" /><path d="M0 -38C20 -42 38 -40 50 -34" stroke="var(--main)" stroke-width="2.8" />') + `<g transform="translate(50 -34)"><g class="hang">${tint('gold', '<path d="M0 0V24" stroke="var(--main)" stroke-width="2.8" /><path d="M-5 24H5L8 48H-8Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.2" /><path d="M-3 30L-4 46M3 30L4 46" stroke="var(--deep)" />')}</g></g>`,
	pencil: `<g transform="rotate(24)">${tint('yellow', '<path d="M-8 -78H8V-6H-8Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-3 -78V-6M3 -78V-6" stroke="var(--deep)" opacity="0.6" />')}<path d="M-8 -6H8L0 14Z" fill="#f8ecd4" stroke="#a98b5c" stroke-width="1.4" /><path d="M-3 6.5H3L0 14Z" fill="#26364f" /><path d="M-8 -86H8V-78H-8Z" fill="#c9d3dd" stroke="#7b8794" stroke-width="1.2" />${tint('lotus', '<path d="M-8 -86V-92C-8 -98 8 -98 8 -92V-86Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.4" />')}</g>`,
	butterfly: `<g transform="translate(0 -20) rotate(12)"><g class="flap">${tint('violet', '<path d="M0 0C-12 -34 -48 -40 -50 -16C-50 2 -24 8 0 2C24 8 50 2 50 -16C48 -40 12 -34 0 0Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.8" /><path d="M0 2C-22 4 -36 14 -32 26C-26 38 -6 26 0 4C6 26 26 38 32 26C36 14 22 4 0 2Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.8" />')}<circle cx="-35" cy="-17" r="5" fill="#ffd63f" /><circle cx="35" cy="-17" r="5" fill="#ffd63f" /></g><path d="M0 -12V20" stroke="#523520" stroke-width="5" /><path d="M0 -12C-3 -22 -8 -28 -13 -30M0 -12C3 -22 8 -28 13 -30" stroke="#523520" stroke-width="1.6" /></g>`,
	straw: tint('gold', `<ellipse cy="2" rx="80" ry="15" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2" /><path d="M-70 4C-40 14 40 14 70 4M-58 -2C-30 8 30 8 58 -2" stroke="var(--deep)" stroke-width="1.2" opacity="0.6" /><path d="M-42 0C-44 -40 -28 -58 0 -58C28 -58 44 -40 42 0C24 9 -24 9 -42 0Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2" /><path d="M-38 -26C-20 -18 20 -18 38 -26M-32 -40C-16 -33 16 -33 32 -40M-20 -51C-10 -47 10 -47 20 -51" stroke="var(--deep)" stroke-width="1.2" opacity="0.6" />`) + tint('red', '<path d="M-42 -2C-24 8 24 8 42 -2V-15C24 -5 -24 -5 -42.5 -15Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.5" />') + '<path d="M-32 -30C-29 -42 -22 -49 -12 -53" stroke="#fff" stroke-width="3.5" opacity="0.8" />',
	coconut: `<path d="M8 -36L24 -78L36 -82" stroke="#96121f" stroke-width="7" /><path d="M8 -36L24 -78L36 -82" stroke="#ff9d8f" stroke-width="4" />${tint('green', '<path d="M-36 -30C-40 6 -20 14 0 14C20 14 40 6 36 -30Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" />')}${tint('ivory', '<ellipse cy="-30" rx="36" ry="11" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.6" />')}${tint('water', '<ellipse cy="-29" rx="25" ry="6.5" fill="url(#ID-light)" />')}<path d="M-14 -30L-22 -72" stroke="#87603f" stroke-width="2.4" />${tint('lotus', '<path d="M-54 -58C-44 -80 -8 -86 8 -68C-2 -70 -10 -68 -16 -64C-24 -68 -32 -66 -36 -60C-42 -62 -48 -62 -54 -58Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" />')}`,
	beret: tint('rust', '<path d="M4 -48C2 -54 6 -58 10 -60" stroke="var(--deep)" stroke-width="5" /><path d="M-52 -4C-70 -22 -44 -50 4 -50C52 -50 74 -30 60 -12C54 -4 46 0 40 2C16 10 -20 10 -40 4Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" /><path d="M-42 -2C-18 8 18 8 42 -2V8C18 18 -18 18 -42 8Z" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="1.5" /><path d="M-48 -22C-40 -36 -18 -42 2 -43" stroke="#fff" stroke-width="3.5" opacity="0.5" />'),
	leaves: `${[[-16, 0, -70, 'leaf:orange', 0.42], [14, 0, 64, 'leaf:gold', 0.4], [2, -4, 8, 'leaf:rust', 0.44]].map(([x, y, angle, name, scale]) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(0 -47)">${make(name)}</g>`).join('')}`,
	beanie: tint('blue', `<path d="M-46 -8C-48 -48 -28 -68 0 -68C28 -68 48 -48 46 -8Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.8" />${row(5, (i, t) => `<path d="M${n(-30 + 60 * t)} -14C${n(-32 + 64 * t)} -40 ${n(-18 + 36 * t)} -58 ${n(-6 + 12 * t)} -66" stroke="var(--deep)" stroke-width="1.6" opacity="0.6" />`)}`) + '<path d="M-44 -34L-33 -26L-22 -36L-11 -26L0 -36L11 -26L22 -36L33 -26L44 -34" stroke="#fff" stroke-width="4" />' + tint('ice', `<path d="M-50 -14H50C55 -14 55 10 50 10H-50C-55 10 -55 -14 -50 -14Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.8" />${row(11, (i, t) => `<path d="M${n(-44 + 88 * t)} -11V7" stroke="var(--deep)" stroke-width="1.6" opacity="0.6" />`)}<circle cy="-74" r="15" fill="url(#ID-snow)" stroke="var(--main)" stroke-width="1.6" /><path d="M-8 -78A10 10 0 0 1 0 -84" stroke="#fff" stroke-width="3.5" />`)
};
// [món, chữ thứ mấy, ở đâu theo bề ngang chữ (0 đến 1), cỡ so với cỡ chữ, góc nghiêng, hạ xuống bao nhiêu so với đỉnh chữ].
// snow: tuyết đọng trên mọi đỉnh chữ; lights: dây đèn chạy dọc cái tên, theo các màu này.
const flags = { wear: [['nonla', 2, 0.5, 0.5, -6], ['flag', 4, 0.42, 0.34, 6]] };
const blooming = { wear: [['flowers', 2, 0.5, 0.52, -4], ['bow', 0, 0.12, 0.27, -10, 0.12]] };
export const OUTFITS = {
	xuan: { wear: [['flowers', 2, 0.5, 0.5, -4], ['butterfly', 5, 0.55, 0.34, 6]] },
	ha: { wear: [['straw', 2, 0.5, 0.5, -8], ['coconut', 5, 0.5, 0.36, 4]] },
	thu: { wear: [['beret', 2, 0.48, 0.5, -8], ['leaves', 5, 0.5, 0.42, 0], ['leaves', 0, 0.86, 0.32, -8]] },
	dong: { snow: true, wear: [['beanie', 2, 0.5, 0.48, -7]] },
	noel: { snow: true, lights: ['red', 'yellow', 'green', 'blue', 'lotus'], wear: [['santa', 2, 0.5, 0.52, -7], ['cane', 5, 0.34, 0.33, 4]] },
	nammoi: { lights: ['gold', 'lotus', 'water', 'violet', 'green'], wear: [['party', 2, 0.5, 0.42, -8], ['party', 5, 0.4, 0.26, 8]] },
	tet: { wear: [['turban', 2, 0.5, 0.5, -5], ['crackers', 5, 0.9, 0.36, 0, 0.06], ['lixi', 0, 0.86, 0.36, 0, 0.03]] },
	phunu83: blooming,
	gioto: { wear: [['feathers', 2, 0.5, 0.5, -4]] },
	thongnhat: flags,
	thieunhi: { wear: [['whirligig', 2, 0.5, 0.48, -6], ['balloons', 5, 0.3, 0.25, 0]] },
	vulan: { wear: [['rosepin', 2, 0.14, 0.36, -8, 0.16], ['rosepin', 0, 0.12, 0.34, 6, 0.2]] },
	quockhanh: flags,
	trungthu: { wear: [['ears', 2, 0.5, 0.46, -4], ['mooncake', 5, 0.5, 0.36, 4]] },
	phunu2010: blooming,
	nhagiao: { wear: [['graduate', 2, 0.5, 0.48, -7], ['pencil', 5, 0.3, 0.34, -4]] }
};

// Tuyết đọng: runs là những đoạn đỉnh chữ [[x, y], …], em là cỡ chữ.
export function drift(run, em, seed, thick = 1) {
	const top = [];
	const under = [];
	run.forEach(([x, y], i) => {
		const t = i / (run.length - 1);
		const ends = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 4));
		const swell = 1 + 0.22 * Math.sin(t * 7 + seed) + 0.12 * Math.sin(t * 15 + seed * 2);
		top.push(`${n(x)} ${n(y - em * 0.036 * thick * ends * swell)}`);
		under.unshift(`${n(x)} ${n(y + em * (0.014 + 0.016 * Math.max(0, Math.sin(t * 11 + seed))) * ends)}`);
	});
	return tint('ice', `<path d="M${top.concat(under).join('L')}Z" fill="url(#ID-snow)" stroke="var(--main)" stroke-width="${n(em * 0.004)}" />`);
}
// Dây đèn võng từ điểm này qua điểm kia.
function string(points, em, colors) {
	let wires = '';
	let bulbs = '';
	let count = 0;
	for (let i = 1; i < points.length; i++) {
		const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
		const [mx, my] = [(ax + bx) / 2, Math.max(ay, by) + em * 0.13];
		wires += `M${n(ax)} ${n(ay)}Q${n(mx)} ${n(my)} ${n(bx)} ${n(by)}`;
		const many = Math.max(2, Math.round((bx - ax) / (em * 0.115)));
		for (let k = 0; k < many; k++) {
			const t = (k + 0.5) / many;
			const x = (1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx;
			const y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by;
			const color = colors[count % colors.length];
			bulbs += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n((t - 0.5) * -26)}) scale(${(em * 0.00265).toFixed(3)})">${tint(color, '<circle cy="12" r="19" fill="url(#ID-glow)" class="twinkle" style="animation-delay: -DELAYs" /><path d="M0 2C-9 9 -8 20 0 25C8 20 9 9 0 2Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.2" /><path d="M-3 9V14" stroke="#fff" stroke-width="2" />').replace('DELAY', ((count * 0.37) % 1.8).toFixed(2))}<path d="M-4 -3H4V4H-4Z" fill="#2b7238" /></g>`;
			count++;
		}
	}
	return tint('green', `<path d="${wires}" stroke="var(--deep)" stroke-width="${n(em * 0.012)}" /><path d="${wires}" stroke="var(--main)" stroke-width="${n(em * 0.005)}" />`) + bulbs;
}
// Hoa lá đậu trên đỉnh chữ, để trang mở càng lâu (mức từ 0 tới 5) càng nhiều. Món đã đậu thì nằm yên chỗ cũ.
function bits({ pile, shapes }, runs, em, levelOf) {
	if (pile !== 'bits') return '';
	const chance = (a, b) => Math.abs((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1);
	let out = '';
	runs.forEach((run, r) => {
		const room = Math.max(1, Math.round((run.at(-1)[0] - run[0][0]) / (em * 0.075)));
		for (let k = 0; k < Math.ceil((room * levelOf(run.letter)) / 5); k++) {
			const [x, y] = run[Math.floor((0.08 + 0.84 * chance(k + 1, r)) * run.length)];
			const size = em * (0.07 + 0.035 * chance(r, k + 3));
			out += `<g transform="translate(${n(x)} ${n(y - size * 0.2 - em * 0.012 * chance(k, r + 5))}) scale(1 0.62) rotate(${n(360 * chance(k, r + 9))}) scale(${(size / 100).toFixed(3)})">${make(shapes[(k + r) % shapes.length])}</g>`;
		}
	});
	return out;
}
// shape: { em, glyphs: [{ left, right, top }], runs }. Chữ ngắn hơn sáu ký tự (404) thì đồ của chữ thứ mấy dồn về ký tự tương ứng.
export function dressUp(key, { em, glyphs, runs }, levelOf) {
	const { wear, snow, lights } = OUTFITS[key];
	const short = glyphs.length < 6;
	const spot = (index) => (short ? [0, 1, 1, 1, 2, 2][index] : index);
	let out = snow ? runs.map((run, i) => drift(run, em, i * 1.7, 1 + levelOf(run.letter) * 0.36)).join('') : bits(LOOKS[key].fine, runs, em, levelOf);
	if (lights) {
		const at = ([index, across]) => [glyphs[index].left + (glyphs[index].right - glyphs[index].left) * across, glyphs[index].top + em * (index ? 0.1 : 0.3)];
		out += string((short ? [[0, 0.2], [1, 0.5], [2, 0.9]] : [[0, 0.1], [0, 0.9], [1, 0.5], [2, 0.5], [3, 0.5], [4, 0.6], [5, 0.95]]).map(at), em, lights);
	}
	wear.forEach(([name, index, across, size, angle, lower = 0], order) => {
		const { left, right, top } = glyphs[spot(index)];
		out += `<g transform="translate(${n(left + (right - left) * across)} ${n(top + lower * em)}) rotate(${angle}) scale(${(((short ? 0.6 : 1) * size * em) / 100).toFixed(3)})"><g class="wear" style="animation-delay: ${0.15 + order * 0.16}s">${WEAR[name]}</g></g>`;
	});
	return out;
}
