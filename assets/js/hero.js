import { byId, t } from './theme.js';
import { showDaily } from './daily.js';
import { showToast } from './glass.js';
import { createLens } from './lens.js';
import { decorate, onSeason, seasonName } from './season.js';
import { readSky } from './sky.js';
import { askTilt, whenAskNeeded } from './tilt.js';

// Đầu trang: chữ kính 3D, thấu kính và giờ Việt Nam.
const hero = document.querySelector('.hero');
const lead = hero.querySelector(':scope > .lead');
if (lead) {
	const row = showDaily(lead);
	whenAskNeeded(() => {
		// iPhone: phải bấm đồng ý thì chữ kính mới nghiêng theo máy được.
		const ask = document.createElement('button');
		ask.type = 'button';
		ask.className = 'glass pill tilt';
		ask.title = t('Nghiêng điện thoại để xoay chữ kính', 'Tilt your phone to turn the glass name');
		ask.setAttribute('aria-label', ask.title);
		ask.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="4" width="8" height="16" rx="2" transform="rotate(16 12 12)" /><path d="M4.6 9.4a8 8 0 0 0-.4 5M19.4 14.6a8 8 0 0 0 .4-5" /></svg>';
		ask.addEventListener('click', async () => {
			const allowed = await askTilt().catch(() => false);
			if (allowed) ask.remove();
			showToast(allowed ? ask.title : t('Chưa được phép dùng cảm biến nghiêng', 'Motion access was not allowed'), allowed);
		});
		row.append(ask);
	});
}
let pictures = () => [];
// Kính nằm trên chữ “u” của tên. Trang 404 đặt chỗ khác bằng data-rest.
const lens = createLens(hero, { text: 'h1, .lead, .daily-label, .clock', anchor: 'h1', at: [hero.querySelector('h1').dataset.rest ?? 0.675, 0.53], solid: true, picture: () => pictures() });

const clock = byId('clock');
const timeFormat = new Intl.DateTimeFormat(t('vi-VN', 'en-GB'), { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
const updateClock = () => {
	// Màn hẹp không đủ chỗ cho tên mùa.
	clock.textContent = [t('Việt Nam', 'Vietnam'), timeFormat.format(new Date()), innerWidth >= 760 && seasonName()].filter(Boolean).join(', ');
};
updateClock();
const tick = () => {
	readSky();
	const before = clock.textContent;
	updateClock();
	if (clock.textContent !== before) lens.reread();
};
setInterval(tick, 10000);
onSeason(tick);
pictures = decorate(hero, { perch: document.querySelector('.bar'), branched: () => lens.reread() });
