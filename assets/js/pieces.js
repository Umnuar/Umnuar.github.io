import { ART, around, pane } from './art.js';

// Hình lớn của ngày lễ, đứng ở chỗ của cành cây. Khung 300 × 300, gốc ở giữa.
const n = (value) => value.toFixed(1);
const ring = (radius, width = 1.4) => `<circle r="${radius}" stroke="var(--deep)" stroke-width="${width}" /><circle r="${radius - width * 0.7}" stroke="#fff" stroke-width="0.7" opacity="0.8" />`;
const polar = (radius, angle) => `${n(radius * Math.sin(angle))} ${n(-radius * Math.cos(angle))}`;
const starPath = (points, outer, inner) => `M${Array.from({ length: points * 2 }, (_, i) => polar(i % 2 ? inner : outer, (i * Math.PI) / points)).join('L')}Z`;

// Mặt trống đồng: ngôi sao mười bốn cánh ở giữa, rồi các vành hoa văn và mười hai con chim Lạc bay ngược chiều kim đồng hồ.
const drum = () => {
	const zigzag = `M${Array.from({ length: 97 }, (_, i) => polar(i % 2 ? 74 : 65, (i * Math.PI) / 48)).join('L')}`;
	const edge = `M${Array.from({ length: 145 }, (_, i) => polar(i % 2 ? 143 : 134, (i * Math.PI) / 72)).join('L')}`;
	return `<circle r="147" fill="url(#ID-drum)" stroke="var(--deep)" stroke-width="2.4" />
		<path d="${starPath(14, 40, 15)}" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.3" /><path d="${starPath(14, 34, 13)}" stroke="#fff" stroke-width="0.8" opacity="0.85" />
		${around(14, '<path d="M-3.4 -22L0 -31L3.4 -22M-1.6 -25L0 -28.5L1.6 -25" transform="rotate(12.86)" stroke="var(--deep)" stroke-width="0.9" />')}
		${ring(45)}${ring(48.5, 0.8)}${around(36, '<circle cy="-54.5" r="3" stroke="var(--deep)" stroke-width="1" /><circle cy="-54.5" r="0.9" fill="var(--deep)" />')}${ring(60.5, 0.8)}${ring(63.5)}
		<path d="${zigzag}" stroke="var(--deep)" stroke-width="1.1" />${ring(76.5)}${ring(80, 0.8)}
		${around(12, `<g transform="translate(0 -99) scale(0.42)">${ART.lac}</g>`)}
		${ring(117, 0.8)}${ring(120.5)}${around(48, '<circle cy="-126.4" r="2.7" stroke="var(--deep)" stroke-width="1" />')}${ring(132)}<path d="${edge}" stroke="var(--deep)" stroke-width="1" />`;
};
// Ngôi sao năm cánh cắt cạnh, mỗi cánh một mặt sáng một mặt tối.
const star = () => `${ring(142, 1)}${ring(136, 0.7)}${around(60, '<path d="M0 -127V-132" stroke="var(--deep)" stroke-width="1" opacity="0.7" />')}
	${around(5, `<path d="M0 0L0 -118L${polar(45, Math.PI / 5)}Z" fill="url(#ID-dark)" stroke="var(--deep)" stroke-width="1.2" stroke-linejoin="round" /><path d="M0 0L0 -118L${polar(45, -Math.PI / 5)}Z" fill="url(#ID-light)" stroke="var(--deep)" stroke-width="1.2" stroke-linejoin="round" /><path d="M-2 -100L-2 -14" stroke="#fff" stroke-width="1.6" opacity="0.8" />`)}`;
// Bó hoa hồng gói giấy, buộc nơ.
const bouquet = () => {
	const blooms = [[-58, -62, 0.62], [58, -58, 0.62], [-30, -100, 0.66], [32, -98, 0.64], [0, -62, 0.78], [-32, -26, 0.66], [34, -24, 0.66]];
	const leaves = [[-84, -40, -62], [84, -36, 62], [-66, -104, -36], [66, -102, 36], [0, -132, 0], [-92, -78, -58], [92, -74, 58]];
	return `${leaves.map(([x, y, angle]) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(0.62)">${ART.leaf}</g>`).join('')}
		<path d="M-14 74L-34 142M-5 74L-9 148M6 74L16 146M14 74L38 138" stroke="var(--deep)" stroke-width="3" />
		<path d="M-88 -26C-60 10 -30 44 -13 78H13C30 44 60 10 88 -26C50 -8 24 -20 0 -4C-24 -20 -50 -8 -88 -26Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.6" />
		${blooms.map(([x, y, scale]) => `<g transform="translate(${x} ${y}) scale(${scale})">${ART.rose}</g>`).join('')}
		<path d="M-88 -26C-52 -4 -22 22 -4 78H4C22 22 52 -4 88 -26C62 24 34 52 16 84H-16C-34 52 -62 24 -88 -26Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.6" /><path d="M-62 2C-40 24 -22 48 -10 76M62 2C40 24 22 48 10 76" stroke="#fff" stroke-width="1.4" opacity="0.8" />
		<path d="M0 82C-20 62 -46 62 -46 78C-46 96 -20 98 0 82C20 62 46 62 46 78C46 96 20 98 0 82ZM-3 86L-24 122L-14 118L-10 128L2 90M3 86L26 120L16 118L13 128L-1 90" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="1.5" /><circle cy="82" r="7" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.4" />`;
};
// Diều sáo: cánh hình lá cong hai đầu lên, đuôi trăng khuyết, ba ống sáo trên lưng, tua giấy bay phía sau.
const kite = () => `<g transform="rotate(-15) translate(0 -8)"><path d="M0 24C10 70 -34 104 -6 158" stroke="var(--deep)" stroke-width="1.2" />
	<g class="hang"><path d="M-46 62C-70 82 -44 102 -72 130M46 62C22 86 54 104 30 134" stroke="var(--deep)" stroke-width="5" /><path d="M-47 62C-71 82 -45 102 -73 130M45 62C21 86 53 104 29 134" stroke="#fff" stroke-width="1.6" /></g>
	<path d="M0 -40V92" stroke="var(--deep)" stroke-width="5" /><path d="M-1 -36V90" stroke="#fff" stroke-width="1.2" />
	<path d="M0 -52C-54 -52 -104 -62 -148 -84C-122 -22 -66 26 0 26C66 26 122 -22 148 -84C104 -62 54 -52 0 -52Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="2.2" /><path d="M-128 -68C-90 -52 -48 -44 0 -44C48 -44 90 -52 128 -68" stroke="#fff" stroke-width="2.2" opacity="0.9" />
	<path d="M0 -52V26M-34 -53C-38 -30 -36 -4 -30 23M34 -53C38 -30 36 -4 30 23M-70 -58C-74 -36 -70 -14 -62 11M70 -58C74 -36 70 -14 62 11M-106 -67C-108 -50 -104 -34 -94 -13M106 -67C108 -50 104 -34 94 -13" stroke="var(--deep)" stroke-width="1" opacity="0.7" />
	<g transform="translate(0 -12)">${around(8, '<path d="M0 -4C-8 -10 -8 -20 0 -25C8 -20 8 -10 0 -4Z" fill="url(#ID-body)" stroke="var(--deep)" stroke-width="0.9" />')}<circle r="4" fill="#fff" stroke="var(--deep)" /></g>
	<path d="M-40 -66H40M-30 -79H30M-20 -91H20" stroke="var(--deep)" stroke-width="9" /><path d="M-39 -68.5H39M-29 -81.5H29M-19 -93.5H19" stroke="#fff" stroke-width="2" opacity="0.85" />
	<path d="M-62 40C-46 84 -22 98 0 98C22 98 46 84 62 40C44 62 22 70 0 70C-22 70 -44 62 -62 40Z" fill="url(#ID-paper)" stroke="var(--deep)" stroke-width="1.8" /><path d="M-52 58C-36 74 -18 80 0 80C18 80 36 74 52 58" stroke="#fff" stroke-width="1.6" opacity="0.85" /></g>`;
// Đèn hoa đăng: hoa sen thả trên mặt nước, ngọn nến ở giữa.
const lotus = () => {
	const petal = 'M0 0C-30 -24 -32 -72 0 -108C32 -72 30 -24 0 0Z';
	const row = (angles, scale, y) => angles.map((angle) => `<g transform="translate(0 ${y}) rotate(${angle}) scale(${scale})">${pane(petal)}<path d="M0 -14V-92M-7 -20C-13 -44 -12 -66 -5 -84M7 -20C13 -44 12 -66 5 -84" stroke="#fff" stroke-width="0.9" opacity="0.55" /></g>`).join('');
	return `<circle cy="-34" r="116" fill="url(#ID-glow)" />
		<path d="M-140 92C-96 78 96 78 140 92M-112 108C-70 96 70 96 112 108M-70 122C-40 114 40 114 70 122" stroke="var(--deep)" stroke-width="1.6" opacity="0.65" />
		${row([-34, 34, 0], 1.12, 52)}<path d="M0 -92C-13 -76 -14 -62 0 -54C14 -62 13 -76 0 -92Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.2" /><path d="M0 -54V-44" stroke="var(--deep)" stroke-width="1.6" /><path d="M-9 -44H9V40H-9Z" fill="url(#ID-lamp)" stroke="var(--deep)" stroke-width="1.2" />
		${row([-78, 78, -56, 56], 1.06, 62)}${row([-46, 46, -20, 20], 0.86, 70)}${row([-92, 92, -70, 70], 0.8, 76)}${row([0, -36, 36], 0.6, 80)}`;
};
export const PIECES = { drum, star, bouquet, kite, lotus };
