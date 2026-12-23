import { t } from './theme.js';
import { dayNumber, feast } from './lunar.js';

// Đèn chiếu lên kính đi theo mặt trời ở Việt Nam: sáng ở bên trái, trưa ở trên đầu, chiều sang phải. Ban đêm là ánh trăng.
const SUNRISE = 5.75;
const SUNSET = 18;
const TIMES = [[6.6, 'buổi sáng', 'morning light'], [12, 'buổi trưa', 'midday light'], [17.2, 'buổi chiều', 'late afternoon light'], [21, 'ban đêm', 'moonlight'], [null, 'giờ hiện tại', 'the light right now']];
const wanted = parseFloat(new URLSearchParams(location.search).get('gio')); // ?gio=21 để xem thử
let chosen = wanted >= 0 && wanted < 24 ? wanted : null;
let picked = -1;
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });

export const sky = { x: 0, y: 0, power: 1, night: false, along: 0 };
const listeners = [];
export const onSky = (listener) => listeners.push(listener);
export function readSky() {
	const [hour, minute] = clock.format(new Date()).split(':').map(Number);
	const now = chosen ?? hour + minute / 60;
	const night = now < SUNRISE || now >= SUNSET;
	const along = night ? ((now - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE) : (now - SUNRISE) / (SUNSET - SUNRISE);
	const next = { x: -0.5 + along, y: 0.2 + (night ? 0.3 : 0.36) * Math.sin(Math.PI * along), power: night ? 0.72 : 1, night, along };
	if (Math.abs(next.x - sky.x) < 0.002 && next.night === sky.night && sky.y) return;
	Object.assign(sky, next);
	// Bóng của thấu kính đổ về phía đối diện, mặt trời càng thấp bóng càng dài.
	document.documentElement.style.setProperty('--shade-x', `${(-sky.x * 56).toFixed(1)}px`);
	document.documentElement.style.setProperty('--shade-y', `${(30 - sky.y * 22).toFixed(1)}px`);
	for (const listener of listeners) listener();
}
readSky();
export function nextHour() {
	picked = (picked + 1) % TIMES.length;
	chosen = TIMES[picked][0];
	readSky();
	return t(TIMES[picked][1], TIMES[picked][2]);
}

// Trăng đúng hình của đêm nay: 0 là không trăng, 0,5 là trăng tròn.
const phase = feast?.key === 'trungthu' && !feast.left ? 0.5 : ((dayNumber - 2451550.1) / 29.530588853) % 1;
export function drawMoon(full) {
	const age = full ? 0.5 : phase;
	const waxing = age <= 0.5;
	const part = waxing ? age : 1 - age;
	const bulge = (46 * Math.abs(Math.cos(2 * Math.PI * part))).toFixed(1);
	const lit = `M0 -46A46 46 0 0 1 0 46A${bulge} 46 0 0 ${part > 0.25 ? 1 : 0} 0 -46Z`;
	const craters = [[-14, -16, 9], [12, -24, 5], [18, 4, 11], [-8, 14, 6], [-26, 4, 5], [4, 32, 7], [26, 22, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000" opacity="0.11" /><circle cx="${x + 0.8}" cy="${y + 1}" r="${r - 0.6}" stroke="#fff" stroke-width="0.7" opacity="0.5" />`).join('');
	return `<defs><radialGradient id="ID-moon" cx="0.4" cy="0.34" r="0.75"><stop offset="0" stop-color="#fff" /><stop offset="0.6" stop-color="#e4e4e4" /><stop offset="1" stop-color="#9c9c9c" /></radialGradient><clipPath id="ID-lit"><path d="${lit}" /></clipPath></defs>
		<circle r="46" fill="var(--dim)" stroke="var(--deep)" stroke-width="0.8" stroke-opacity="0.6" />
		<g transform="${waxing ? '' : 'scale(-1 1)'}"><g clip-path="url(#ID-lit)"><circle r="46" fill="url(#ID-moon)" />${craters}</g></g>`;
}
