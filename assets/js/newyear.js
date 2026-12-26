import { t } from './theme.js';
import { now } from './calendar.js';
import { showToast } from './glass.js';
import { celebrate, onSeason, seasonNow, showSeason } from './season.js';

// Mười giây cuối năm: khối chữ tên chảy thành số 10, 9, 8… rồi thành năm mới giữa loạt pháo hoa.
let hero = null;
let letters = () => null;
let flat = null; // chữ thường, cho máy không có khối chữ 3D
let ending = 0;
let preview = 0;
let busy = false;
export function setStage(host, find) {
	hero = host;
	letters = find;
}
function say(text) {
	hero.classList.add('counting');
	if (letters()?.morph?.(text)) return flat?.remove();
	flat ??= Object.assign(document.createElement('p'), { className: 'tally' });
	flat.setAttribute('aria-hidden', 'true');
	flat.textContent = text;
	hero.append(flat);
}
function finish() {
	flat?.remove();
	const melting = letters()?.staged && letters().morph('');
	setTimeout(() => {
		letters()?.settle?.();
		hero.classList.remove('counting');
		busy = false;
	}, melting ? 650 : 0);
}
// Đang đếm mà đổi mùa hoặc tắt trang trí thì thôi đếm, trả lại đầu trang.
onSeason(() => {
	if (seasonNow() === 'nammoi' || !hero?.classList.contains('counting')) return;
	clearTimeout(preview);
	clearTimeout(ending);
	finish();
});
const NUMBERS = Array.from({ length: 10 }, (_, i) => String(i + 1));
// left: còn bao nhiêu giây. Dựng sẵn từng số trong nửa phút trước đó để lúc đếm không bị khựng.
export function count(left, year = now().getUTCFullYear() + 1) {
	if (seasonNow() !== 'nammoi') return;
	if (left <= 10) {
		say(String(left));
		// Dựng số kế tiếp lúc số này đã đứng yên.
		return setTimeout(() => letters()?.staged && letters().prepare(String(left > 1 ? left - 1 : year)), 640);
	}
	if (left <= 30) letters()?.prepare?.([...NUMBERS, String(year), ''][30 - left] ?? '');
}
export function welcome(year) {
	if (seasonNow() !== 'nammoi') return;
	say(String(year));
	for (const wait of [0, 1300, 2600]) setTimeout(celebrate, wait);
	showToast(t(`Chúc mừng năm mới ${year}`, `Happy New Year ${year}`), true);
	clearTimeout(ending);
	ending = setTimeout(finish, 5600);
}
// Xem thử từ bảng lệnh.
export function previewCount() {
	if (busy || hero.classList.contains('counting')) return;
	busy = true;
	const before = seasonNow();
	const year = now().getUTCFullYear() + 1;
	scrollTo({ top: 0 });
	showSeason('nammoi');
	let left = 10;
	(function next() {
		if (left) {
			count(left--);
			preview = setTimeout(next, 1000);
			return;
		}
		welcome(year);
		preview = setTimeout(() => before && seasonNow() === 'nammoi' && showSeason(before), 9000);
	})();
}
