// Hình vẽ của phần trang trí, trong khung 100 × 100, gốc ở giữa. ID được thay bằng tên riêng của từng chỗ dùng.
const around = (count, shape) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i})">${shape}</g>`).join('');
const PETAL = 'M0 -3C-19 -13 -20 -38 -6 -46L0 -40L6 -46C20 -38 19 -13 0 -3Z';
const MAI = 'M0 -2C-10 -8 -23 -20 -20 -33C-17 -45 -6 -48 0 -46C6 -48 17 -45 20 -33C23 -20 10 -8 0 -2Z';
const LEAF = 'M0 47C-3 38 -5 32 -11 22C-31 -2 -29 -33 0 -47C29 -33 31 -2 11 22C5 32 3 38 0 47Z';
const point = (i, radius) => `${(radius * Math.sin((i * Math.PI) / 5)).toFixed(1)} ${(-radius * Math.cos((i * Math.PI) / 5)).toFixed(1)}`;
const STAR = `M${Array.from({ length: 10 }, (_, i) => point(i, i % 2 ? 14.5 : 37)).join('L')}Z`;
const RIBS = Array.from({ length: 10 }, (_, i) => `M0 0L${point(i, i % 2 ? 14.5 : 37)}`).join('');
const line = (d, width = 5) => `<path d="${d}" stroke="var(--deep)" stroke-width="${width}" /><path d="${d}" stroke="#fff" stroke-width="${width * 0.28}" transform="translate(-0.7 -0.7)" opacity="0.9" />`;
const pane = (d) => `<path d="${d}" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.4" /><path d="${d}" stroke="#fff" stroke-width="1.8" transform="translate(-0.4 0.4) scale(0.93)" opacity="0.75" />`;
export const ART = {
	petal: `<g transform="translate(0 45) scale(1.9)">${pane(PETAL)}</g>`,
	blossom: around(5, pane(PETAL)) + around(9, '<path d="M0 0V-14" stroke="#fff" stroke-width="1.2" /><circle cy="-15" r="2" fill="#fff" />'),
	// Hoa mai: năm cánh tròn.
	round: `<g transform="translate(0 42) scale(1.75)">${pane(MAI)}</g>`,
	mai: around(5, pane(MAI)) + around(10, '<path d="M0 0V-13" stroke="#fff" stroke-width="1.1" /><circle cy="-14" r="2.2" fill="#fff" />'),
	leaf: pane(LEAF) + '<path d="M0 45V-38M0 20C-6 14 -13 11 -18 8M0 20C6 14 13 11 18 8M0 4C-8 -3 -16 -6 -22 -9M0 4C8 -3 16 -6 22 -9M0 -14C-6 -20 -12 -24 -17 -26M0 -14C6 -20 12 -24 17 -26" stroke="#fff" stroke-width="1.3" opacity="0.8" />',
	bud: '<circle r="20" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-9 -8A13 13 0 0 1 3 -13" stroke="#fff" stroke-width="3" />',
	flake: around(6, line('M0 0V-45M-11 -29L0 -19L11 -29M-9 -42L0 -33L9 -42')),
	star: around(6, line('M0 -10V-44M-8 -36L0 -28L8 -36') + line('M-6 -11L6 -11', 4)),
	dot: '<circle r="30" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="2" /><circle cx="-9" cy="-10" r="7" fill="#fff" opacity="0.9" />',
	drop: '<circle r="46" fill="url(#ID-drop)" /><circle r="45" stroke="var(--deep)" stroke-width="1.6" opacity="0.55" /><path d="M-33 -13A36 36 0 0 1 -9 -34" stroke="#fff" stroke-width="7" /><path d="M10 38A40 40 0 0 0 37 13" stroke="#fff" stroke-width="3.5" opacity="0.85" />',
	// Hai loại đèn treo, gốc tọa độ là chỗ buộc dây.
	lantern: `<path d="M0 0V26M0 78V86" stroke="var(--deep)" stroke-width="1.6" /><path d="M-5 88V108M0 88V113M5 88V108" stroke="var(--deep)" stroke-width="1.8" />
		<ellipse cy="52" rx="30" ry="25" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.5" /><path d="M0 27V77M0 27C-21 34 -21 70 0 77M0 27C21 34 21 70 0 77" stroke="var(--deep)" stroke-width="1" opacity="0.65" /><path d="M-22 41A30 25 0 0 1 -9 30" stroke="#fff" stroke-width="3" />
		<path d="M-11 26H11V30H-11ZM-11 75H11V79H-11Z" fill="var(--deep)" /><circle cy="87" r="3.4" fill="var(--deep)" />`,
	starlamp: `<path d="M0 0V12" stroke="var(--deep)" stroke-width="1.6" /><g transform="translate(0 50)"><circle r="37" stroke="var(--deep)" stroke-width="2.6" /><circle r="37" stroke="#fff" stroke-width="0.8" /><path d="${STAR}" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.6" /><path d="${RIBS}" stroke="var(--deep)" stroke-width="0.9" opacity="0.7" /></g><path d="M-24 80C-28 92 -22 98 -26 110M24 80C28 92 22 98 26 110" stroke="var(--deep)" stroke-width="1.8" />`
};
export const GRADIENTS = `<linearGradient id="ID-body" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="var(--deep)" stop-opacity="0.85" /><stop offset="0.5" stop-color="var(--deep)" stop-opacity="0.3" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.7" /></linearGradient>
	<radialGradient id="ID-drop" cx="0.56" cy="0.6" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.5" /><stop offset="0.55" stop-color="var(--deep)" stop-opacity="0.08" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.6" /></radialGradient>
	<radialGradient id="ID-lamp" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#fff" /><stop offset="0.45" stop-color="#fff" stop-opacity="0.75" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.6" /></radialGradient>
	<linearGradient id="ID-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--deep)" stop-opacity="0.55" /><stop offset="1" stop-color="var(--deep)" stop-opacity="0.95" /></linearGradient>
	<linearGradient id="ID-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" /><stop offset="0.55" stop-color="#f4f4f4" /><stop offset="1" stop-color="#c2c2c2" /></linearGradient>`;
