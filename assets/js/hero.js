import { byId, flat, onLanguage, t } from './theme.js';
import { showDaily } from './daily.js';
import { showToast } from './glass.js';
import { createLens } from './lens.js';
import { dressName } from './dress.js';
import { clockText, countdown, feast, secondsLeft } from './calendar.js';
import { count, setStage, welcome } from './newyear.js';
import { decorate, newDay, onSeason, seasonName, seasonNow } from './season.js';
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
const floor = () => (seasonNow() ? 66 : 0);
let pictures = () => [];
let dress = null;
// Kính nằm trên chữ “u” của tên. Trên điện thoại chữ nhỏ, kính che thì khó đọc, nên nó đậu ở chỗ trống bên phải. Trang 404 đặt chỗ khác bằng data-rest.
const narrow = matchMedia('(max-width: 760px)');
const spot = () => (flat.matches ? ['h1', lead ? 0.87 : 0.24, 0.5] : lead && narrow.matches ? ['.daily', 0.84, 0.36] : ['h1', hero.querySelector('h1').dataset.rest ?? 0.675, 0.53]);
const lens = createLens(hero, { text: 'h1, .lead, .daily-label, .clock', spot, solid: true, picture: () => pictures(), dress: () => dress, floor });

const clock = byId('clock');
const updateClock = () => {
	// Màn hẹp không đủ chỗ cho tên mùa, chỉ hiện đồng hồ đếm ngược cuối năm.
	const eve = innerWidth < 760 && countdown();
	clock.textContent = eve ? eve + (innerWidth >= 390 ? t(` tới ${feast.year}`, ` to ${feast.year}`) : '') : [innerWidth >= 360 && t('Việt Nam', 'Vietnam'), clockText(), innerWidth >= 760 && seasonName()].filter(Boolean).join(', ');
};
updateClock();
const tick = () => {
	readSky();
	const before = clock.textContent;
	updateClock();
	if (clock.textContent !== before) lens.reread();
};
setInterval(tick, 10000);
setStage(hero, lens.letters);
// Gọi đúng lúc đồng hồ sang giây mới, để không bỏ sót số nào.
setTimeout(function second() {
	if (newDay()) welcome(feast.year);
	const left = secondsLeft();
	if (left) {
		updateClock();
		count(left);
	}
	setTimeout(second, 1004 - (Date.now() % 1000));
}, 1004 - (Date.now() % 1000));
onSeason(tick);
onLanguage(() => {
	updateClock();
	lens.reread();
});
pictures = decorate(hero, { perch: document.querySelector('.bar'), branched: () => lens.reread(), poke: (side) => lens.letters()?.nudge?.(side) });
dress = dressName(hero, () => lens.reread());
