import { tint } from './colors.js';

// Hình vẽ của phần trang trí, trong khung 100 × 100, gốc ở giữa. ID được thay bằng tên riêng của từng chỗ dùng.
export const around = (count, shape) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i})">${shape}</g>`).join('');
const PETAL = 'M0 -3C-19 -13 -20 -38 -6 -46L0 -40L6 -46C20 -38 19 -13 0 -3Z';
const MAI = 'M0 -2C-10 -8 -23 -20 -20 -33C-17 -45 -6 -48 0 -46C6 -48 17 -45 20 -33C23 -20 10 -8 0 -2Z';
const LEAF = 'M0 47C-3 38 -5 32 -11 22C-31 -2 -29 -33 0 -47C29 -33 31 -2 11 22C5 32 3 38 0 47Z';
const point = (i, radius) => `${(radius * Math.sin((i * Math.PI) / 5)).toFixed(1)} ${(-radius * Math.cos((i * Math.PI) / 5)).toFixed(1)}`;
const STAR = `M${Array.from({ length: 10 }, (_, i) => point(i, i % 2 ? 14.5 : 37)).join('L')}Z`;
const RIBS = Array.from({ length: 10 }, (_, i) => `M0 0L${point(i, i % 2 ? 14.5 : 37)}`).join('');
const line = (d, width = 5) => `<path d="${d}" stroke="var(--deep)" stroke-width="${width}" /><path d="${d}" stroke="var(--main)" stroke-width="${width * 0.7}" /><path d="${d}" stroke="#fff" stroke-width="${width * 0.24}" transform="translate(-0.6 -0.6)" />`;
export const pane = (d) => `<path d="${d}" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.4" /><path d="${d}" stroke="#fff" stroke-width="1.8" transform="translate(-0.4 0.4) scale(0.93)" opacity="0.75" />`;
const ART = {
	petal: `<g transform="translate(0 45) scale(1.9)">${pane(PETAL)}</g>`,
	blossom: around(5, pane(PETAL)) + around(9, tint('gold', '<path d="M0 0V-14" stroke="var(--deep)" stroke-width="1.2" /><circle cy="-15" r="2.4" fill="var(--main)" />')),
	// Hoa mai: năm cánh tròn.
	round: `<g transform="translate(0 42) scale(1.75)">${pane(MAI)}</g>`,
	mai: around(5, pane(MAI)) + around(10, tint('rust', '<path d="M0 0V-13" stroke="var(--main)" stroke-width="1.1" /><circle cy="-14" r="2.2" fill="var(--deep)" />')),
	leaf: pane(LEAF) + '<path d="M0 45V-38M0 20C-6 14 -13 11 -18 8M0 20C6 14 13 11 18 8M0 4C-8 -3 -16 -6 -22 -9M0 4C8 -3 16 -6 22 -9M0 -14C-6 -20 -12 -24 -17 -26M0 -14C6 -20 12 -24 17 -26" stroke="#fff" stroke-width="1.3" opacity="0.8" />',
	bud: '<circle r="20" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-9 -8A13 13 0 0 1 3 -13" stroke="#fff" stroke-width="3" />',
	flake: around(6, line('M0 0V-45M-11 -29L0 -19L11 -29M-9 -42L0 -33L9 -42')),
	star: around(6, line('M0 -10V-44M-8 -36L0 -28L8 -36') + line('M-6 -11L6 -11', 4)),
	dot: '<circle r="30" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="2" /><circle cx="-9" cy="-10" r="7" fill="#fff" opacity="0.9" />',
	drop: '<circle r="46" fill="url(#ID-drop)" /><circle r="45" stroke="var(--deep)" stroke-width="1.6" opacity="0.55" /><path d="M-33 -13A36 36 0 0 1 -9 -34" stroke="#fff" stroke-width="7" /><path d="M10 38A40 40 0 0 0 37 13" stroke="#fff" stroke-width="3.5" opacity="0.85" />',
	// Hoa hồng, trang vở, dải giấy, ngôi sao nhỏ, máy bay giấy, diều, bong bóng, cánh sen, chim Lạc.
	rose: around(5, `<g transform="scale(0.98)">${pane('M0 -6C-24 -14 -28 -38 -10 -47C-4 -50 4 -50 10 -47C28 -38 24 -14 0 -6Z')}</g>`) + `<circle r="26" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.4" /><path d="M-20 -6C-16 -24 12 -26 19 -8C22 8 6 20 -8 16C-20 10 -16 -8 -2 -11C10 -12 14 2 6 8C-2 12 -8 4 -2 -1" stroke="var(--deep)" stroke-width="1.8" /><path d="M-17 -8C-12 -22 10 -23 16 -9M-12 11C-16 2 -10 -8 -1 -8" stroke="#fff" stroke-width="1.4" opacity="0.9" />`,
	page: '<path d="M-34 -44H24L36 -32V44H-34Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.8" /><path d="M24 -44V-32H36" stroke="var(--deep)" stroke-width="1.6" /><path d="M-22 -26H14M-22 -13H26M-22 0H26M-22 13H26M-22 26H8" stroke="#4c92fb" stroke-width="2" opacity="0.75" /><path d="M-27 -43V43" stroke="#e2353a" stroke-width="1.4" opacity="0.7" />',
	ribbon: '<path d="M-10 -44C16 -34 -26 -14 4 0C30 14 -18 30 10 44" stroke="var(--deep)" stroke-width="11" /><path d="M-10 -44C16 -34 -26 -14 4 0C30 14 -18 30 10 44" stroke="#fff" stroke-width="3" transform="translate(-2 -1)" opacity="0.85" />',
	gem: around(5, `<path d="M0 0L0 -46L${point(1, 18)}Z" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="1.6" /><path d="M0 0L0 -46L${point(-1, 18)}Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.6" />`),
	plane: '<path d="M-48 6L46 -34L8 38L-6 14Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2" /><path d="M46 -34L-6 14L-10 36L8 24" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="2" /><path d="M-40 5L36 -28" stroke="#fff" stroke-width="2" opacity="0.8" />',
	kite: '<path d="M0 -46L30 -12L0 32L-30 -12Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2" /><path d="M0 -46V32M-30 -12H30" stroke="var(--deep)" stroke-width="1.6" /><path d="M-3 -36L-23 -13" stroke="#fff" stroke-width="2.4" /><path d="M0 32C-12 40 12 46 0 56C-10 64 10 70 2 78" stroke="var(--deep)" stroke-width="2" />',
	bubble: '<circle r="44" fill="url(#ID-drop)" /><circle r="44" stroke="var(--deep)" stroke-width="1.6" opacity="0.7" /><path d="M-32 -14A35 35 0 0 1 -10 -33" stroke="#fff" stroke-width="6" />',
	lotus: `<g transform="translate(0 44) scale(0.86)">${pane('M0 0C-30 -24 -32 -72 0 -104C32 -72 30 -24 0 0Z')}<path d="M0 -10V-88M-7 -18C-13 -42 -12 -64 -5 -80M7 -18C13 -42 12 -64 5 -80" stroke="#fff" stroke-width="1.2" opacity="0.6" /></g>`,
	lac: '<path d="M-50 -7L-24 -12C-20 -19 -11 -21 -4 -15L14 -8L49 -16L20 0L46 10L10 7C0 12 -12 8 -18 0L-24 -6Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="2" /><path d="M-4 -13C2 -30 12 -40 30 -45C26 -32 20 -18 13 -8ZM-6 6C0 20 8 30 24 36C20 24 16 14 11 7Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="2" /><path d="M-18 -17C-12 -28 -4 -30 4 -28" stroke="var(--deep)" stroke-width="2.4" /><path d="M4 -16C9 -26 15 -33 24 -39M2 -5L30 -10M0 1L26 5" stroke="#fff" stroke-width="1.6" opacity="0.85" /><circle cx="-15" cy="-10" r="2.2" fill="#fff" />',
	// Đồ treo trên cành, gốc tọa độ là chỗ buộc dây.
	bauble: '<path d="M0 0V18" stroke="var(--deep)" stroke-width="1.6" /><path d="M-6 17H6V25H-6Z" fill="#b07405" /><circle cy="50" r="26" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-25 44C-10 52 10 52 25 44M-25 56C-10 64 10 64 25 56" stroke="var(--deep)" stroke-width="1.4" opacity="0.7" /><path d="M-17 41A19 19 0 0 1 -5 32" stroke="#fff" stroke-width="4" />',
	bell: '<path d="M0 0V16" stroke="var(--deep)" stroke-width="1.6" /><circle cy="66" r="5.5" fill="var(--deep)" /><path d="M0 16C-15 18 -17 36 -20 50C-21 56 -26 60 -29 63H29C26 60 21 56 20 50C17 36 15 18 0 16Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-19 52H19" stroke="var(--deep)" stroke-width="1.3" /><path d="M-11 27C-14 34 -14 42 -16 48" stroke="#fff" stroke-width="3.4" />' + tint('red', '<path d="M0 14C-10 2 -24 4 -22 12C-20 20 -8 20 0 14C10 2 24 4 22 12C20 20 8 20 0 14Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.3" />'),
	gemlamp: `<path d="M0 0V18" stroke="var(--deep)" stroke-width="1.6" /><g transform="translate(0 50) scale(0.78)">${around(5, `<path d="M0 0L0 -46L${point(1, 18)}Z" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="1.6" /><path d="M0 0L0 -46L${point(-1, 18)}Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.6" />`)}</g>`,
	lantern: `${tint('gold', '<path d="M0 0V26M0 78V86" stroke="var(--deep)" stroke-width="1.6" /><path d="M-5 88V108M0 88V113M5 88V108" stroke="var(--main)" stroke-width="2.2" />')}
		<ellipse cy="52" rx="30" ry="25" fill="url(#ID-lit)" stroke="var(--deep)" stroke-width="1.5" /><path d="M0 27V77M0 27C-21 34 -21 70 0 77M0 27C21 34 21 70 0 77" stroke="var(--deep)" stroke-width="1" opacity="0.65" /><path d="M-22 41A30 25 0 0 1 -9 30" stroke="#fff" stroke-width="3" />
		${tint('gold', '<path d="M-11 26H11V30H-11ZM-11 75H11V79H-11Z" fill="var(--main)" stroke="var(--deep)" stroke-width="0.8" /><circle cy="87" r="3.4" fill="var(--main)" />')}`,
	starlamp: `${tint('gold', '<path d="M0 0V12" stroke="var(--deep)" stroke-width="1.6" /><circle cy="50" r="37" stroke="var(--main)" stroke-width="3" />')}<g transform="translate(0 50)"><path d="${STAR}" fill="url(#ID-lit)" stroke="var(--deep)" stroke-width="1.6" /><path d="${RIBS}" stroke="var(--deep)" stroke-width="0.9" opacity="0.7" /></g>${tint('lotus', '<path d="M-24 80C-28 92 -22 98 -26 110M24 80C28 92 22 98 26 110" stroke="var(--main)" stroke-width="2.4" />')}`
};
// 'petal:pink' là hình cánh hoa tô màu hồng.
export const make = (name) => {
	const [shape, color] = name.split(':');
	return tint(color, ART[shape]);
};
