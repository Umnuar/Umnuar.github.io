import { byId, t } from './theme.js';
import { createLens } from './lens.js';
import { decorate, onSeason, seasonName } from './season.js';

// Đầu trang: chữ kính 3D, thấu kính và giờ Việt Nam.
const hero = document.querySelector('.hero');
let branch = () => null;
// Kính nằm trên chữ “u” của tên. Trang 404 đặt chỗ khác bằng data-rest.
const lens = createLens(hero, { text: 'h1, .lead, .clock', anchor: 'h1', at: [hero.querySelector('h1').dataset.rest ?? 0.675, 0.53], solid: true, picture: () => branch() });

const clock = byId('clock');
const timeFormat = new Intl.DateTimeFormat(t('vi-VN', 'en-GB'), { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
const updateClock = () => {
	// Màn hẹp không đủ chỗ cho tên mùa.
	clock.textContent = [t('Việt Nam', 'Vietnam'), timeFormat.format(new Date()), innerWidth >= 760 && seasonName()].filter(Boolean).join(', ');
};
updateClock();
const tick = () => {
	const before = clock.textContent;
	updateClock();
	if (clock.textContent !== before) lens.reread();
};
setInterval(tick, 10000);
onSeason(tick);
branch = decorate(hero, { perch: document.querySelector('.bar'), branched: () => lens.reread() });
