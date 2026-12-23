import { byId, t } from './theme.js';
import { createLens } from './lens.js';

// Đầu trang: chữ kính 3D, thấu kính và giờ Việt Nam.
const hero = document.querySelector('.hero');
// Kính nằm trên chữ “u” của tên. Trang 404 đặt chỗ khác bằng data-rest.
const lens = createLens(hero, { text: 'h1, .lead, .clock', anchor: 'h1', at: [hero.querySelector('h1').dataset.rest ?? 0.675, 0.53], solid: true });

const clock = byId('clock');
const timeFormat = new Intl.DateTimeFormat(t('vi-VN', 'en-GB'), { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
const updateClock = () => {
	clock.textContent = `${t('Việt Nam', 'Vietnam')}, ${timeFormat.format(new Date())}`;
};
updateClock();
setInterval(() => {
	const before = clock.textContent;
	updateClock();
	if (clock.textContent !== before) lens.reread();
}, 10000);
