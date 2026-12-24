import { pick as t } from './theme.js';
import { toLunar, yearName } from './lunar.js';

// Giờ, ngày và ngày lễ ở Việt Nam (luôn là GMT+7).
// Xem thử một ngày hay một giờ khác: ?ngay=2027-02-06, ?gio=21. Đồng hồ vẫn chạy tiếp từ đó.
const DAY = 86400000;
const query = new URLSearchParams(location.search);
const real = () => Date.now() + 7 * 3600000;
const shift = (() => {
	const now = real();
	const midnight = Math.floor(now / DAY) * DAY;
	const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(query.get('ngay') ?? '') ?? [];
	const hour = parseFloat(query.get('gio'));
	return (year ? Date.UTC(year, month - 1, day) : midnight) + (hour >= 0 && hour < 24 ? hour * 3600000 : now - midnight) - now;
})();
// Các hàm getUTC… của giá trị này cho ra giờ Việt Nam.
export const now = () => new Date(real() + shift);
export const hours = () => ((real() + shift) % DAY) / 3600000;
export const clockText = () => now().toISOString().slice(11, 16);
export const dayNumber = Math.floor((real() + shift) / DAY + 2440588);

const read = (time) => {
	const date = new Date(time);
	const solar = { day: date.getUTCDate(), month: date.getUTCMonth() + 1, year: date.getUTCFullYear() };
	return { solar, lunar: toLunar(solar.year, solar.month, solar.day) };
};
const solar = (day, month) => (date) => date.solar.day === day && date.solar.month === month;
const lunar = (day, month) => (date) => date.lunar.day === day && date.lunar.month === month && !date.lunar.leap;
// is: đúng ngày lễ; before, after: trang trí thêm mấy ngày trước và sau; from: chưa tới ngày này thì chưa trang trí.
const FEASTS = {
	noel: { names: ['Giáng sinh', 'Christmas'], is: solar(25, 12), before: 5 },
	nammoi: { names: ['Năm mới', 'New Year'], is: solar(1, 1), before: 1 },
	// Từ 23 tháng Chạp đưa ông Táo tới hết mùng bảy hạ nêu.
	tet: { names: ['Tết', 'Tết'], is: lunar(1, 1), before: 8, after: 6, from: ({ lunar }) => lunar.day >= 23 },
	phunu83: { names: ['Quốc tế Phụ nữ', 'International Women’s Day'], is: solar(8, 3), before: 2 },
	gioto: { names: ['Giỗ Tổ Hùng Vương', 'Hùng Kings’ Day'], is: lunar(10, 3), before: 2 },
	thongnhat: { names: ['ngày Thống nhất', 'Reunification Day'], is: solar(30, 4), before: 2 },
	thieunhi: { names: ['Quốc tế Thiếu nhi', 'Children’s Day'], is: solar(1, 6), before: 2 },
	vulan: { names: ['lễ Vu Lan', 'Vu Lan'], is: lunar(15, 7), before: 2 },
	quockhanh: { names: ['Quốc khánh', 'Vietnam’s National Day'], is: solar(2, 9), before: 2 },
	trungthu: { names: ['Trung thu', 'Mid-Autumn'], is: lunar(15, 8), before: 7, after: 1 },
	phunu2010: { names: ['ngày Phụ nữ Việt Nam', 'Vietnamese Women’s Day'], is: solar(20, 10), before: 2 },
	nhagiao: { names: ['ngày Nhà giáo', 'Vietnamese Teachers’ Day'], is: solar(20, 11), before: 2 }
};
export const FEAST_KEYS = Object.keys(FEASTS);
export const feastName = (key) => t(...FEASTS[key].names);

// Ngày lễ của hôm nay: { key, left, year }, left là số ngày còn lại. Hai lễ gần nhau thì lấy lễ tới trước.
export let feast = null;
export let month = 1;
let today = 0;
export function readDay() {
	const day = Math.floor((real() + shift) / DAY) * DAY;
	if (day === today) return false;
	today = day;
	const date = read(day);
	month = date.solar.month;
	const near = [];
	for (const key of FEAST_KEYS) {
		const { is, before, after = 0, from } = FEASTS[key];
		for (let left = -after; left <= before; left++) {
			const then = read(day + left * DAY);
			if (!is(then) || (left > 0 && from && !from(date))) continue;
			near.push({ key, left: Math.max(0, left), year: key === 'tet' ? then.lunar.year : then.solar.year });
		}
	}
	feast = near.sort((a, b) => a.left - b.left)[0] ?? null;
	return true;
}
readDay();

// Lần tới của một ngày lễ, để bảng lệnh xem thử theo đúng thứ tự trong năm.
export function nextDate(key) {
	for (let left = 0; left < 400; left++) {
		const date = read(today + left * DAY);
		if (FEASTS[key].is(date)) return { left, text: t(`${date.solar.day}/${date.solar.month}/${date.solar.year}`, new Date(today + left * DAY).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })) };
	}
	return null;
}

const two = (value) => String(Math.floor(value)).padStart(2, '0');
const upper = (text) => text[0].toUpperCase() + text.slice(1);
// Ngày cuối năm thì đếm ngược từng giây tới 0 giờ.
export const secondsLeft = () => (feast?.key === 'nammoi' && feast.left ? Math.ceil((DAY - ((real() + shift) % DAY)) / 1000) : null);
export const countdown = () => {
	const left = secondsLeft();
	if (left === null) return null;
	return `${two(left / 3600)}:${two((left / 60) % 60)}:${two(left % 60)}`;
};
export function feastText() {
	const name = feastName(feast.key);
	const { left, year } = feast;
	if (countdown()) return t(`còn ${countdown()} tới năm ${year}`, `${countdown()} until ${year}`);
	if (left === 1) return t(`mai là ${name}`, `${name} is tomorrow`);
	if (left) return t(`${left} ngày nữa là ${name}`, `${name} in ${left} days`);
	if (feast.key === 'tet') return t(`Tết ${yearName(year)[0]}`, `Tết, ${yearName(year)[1]}`);
	if (feast.key === 'nammoi') return t(`Năm mới ${year}`, `Happy New Year ${year}`);
	return upper(name);
}
