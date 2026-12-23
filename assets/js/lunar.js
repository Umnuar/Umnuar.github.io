// Lịch âm Việt Nam (múi giờ GMT+7), theo cách tính của Hồ Ngọc Đức: tháng âm bắt đầu vào ngày có trăng non,
// đông chí luôn nằm trong tháng mười một.
const ZONE = 7 / 24;
const RAD = Math.PI / 180;
const sin = (degrees) => Math.sin(degrees * RAD);
// Số ngày Julius của một ngày dương lịch.
const julian = (year, month, day) => Math.floor(Date.UTC(year, month - 1, day) / 86400000 + 2440588);

function newMoon(k) {
	const T = k / 1236.85;
	const M = 359.2242 + 29.10535608 * k - 0.0000333 * T * T - 0.00000347 * T ** 3;
	const P = 306.0253 + 385.81691806 * k + 0.0107306 * T * T + 0.00001236 * T ** 3;
	const F = 21.2964 + 390.67050646 * k - 0.0016528 * T * T - 0.00000239 * T ** 3;
	const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * T * T - 0.000000155 * T ** 3 + 0.00033 * sin(166.56 + 132.87 * T - 0.009173 * T * T);
	const shift =
		(0.1734 - 0.000393 * T) * sin(M) + 0.0021 * sin(2 * M) - 0.4068 * sin(P) + 0.0161 * sin(2 * P) - 0.0004 * sin(3 * P) + 0.0104 * sin(2 * F) - 0.0051 * sin(M + P) - 0.0074 * sin(M - P) + 0.0004 * sin(2 * F + M) - 0.0004 * sin(2 * F - M) - 0.0006 * sin(2 * F + P) + 0.001 * sin(2 * F - P) + 0.0005 * sin(2 * P + M);
	const drift = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T * T - 0.00000845 * T ** 3 - 0.000000081 * T ** 4 : -0.000278 + 0.000265 * T + 0.000262 * T * T;
	return Math.floor(mean + shift - drift + 0.5 + ZONE);
}
// Mặt trời đang ở cung nào trong mười hai cung, tính lúc nửa đêm.
function sunSign(day) {
	const T = (day - 0.5 - ZONE - 2451545) / 36525;
	const M = 357.5291 + 35999.0503 * T - 0.0001559 * T * T - 0.00000048 * T ** 3;
	const L = 280.46645 + 36000.76983 * T + 0.0003032 * T * T + (1.9146 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.00029 * sin(3 * M);
	return Math.floor((((L % 360) + 360) % 360) / 30);
}
function eleventhMonth(year) {
	const k = Math.floor((julian(year, 12, 31) - 2415021) / 29.530588853);
	const start = newMoon(k);
	return sunSign(start) >= 9 ? newMoon(k - 1) : start;
}
function leapAfter(eleventh) {
	const k = Math.floor((eleventh - 2415021.076998695) / 29.530588853 + 0.5);
	let i = 1;
	let sign = sunSign(newMoon(k + i));
	let before;
	do {
		before = sign;
		sign = sunSign(newMoon(k + ++i));
	} while (sign !== before && i < 14);
	return i - 1;
}
export function toLunar(year, month, day) {
	const today = julian(year, month, day);
	const k = Math.floor((today - 2415021.076998695) / 29.530588853);
	let start = newMoon(k + 1);
	if (start > today) start = newMoon(k);
	let from = eleventhMonth(year);
	let to = from;
	let lunarYear = year;
	if (from >= start) from = eleventhMonth(year - 1);
	else {
		lunarYear = year + 1;
		to = eleventhMonth(year + 1);
	}
	const passed = Math.floor((start - from) / 29);
	let lunarMonth = passed + 11;
	let leap = false;
	if (to - from > 365) {
		const extra = leapAfter(from);
		if (passed >= extra) {
			lunarMonth = passed + 10;
			leap = passed === extra;
		}
	}
	if (lunarMonth > 12) lunarMonth -= 12;
	if (lunarMonth >= 11 && passed < 4) lunarYear -= 1;
	return { day: today - start + 1, month: lunarMonth, year: lunarYear, leap };
}

// Hôm nay ở Việt Nam. ?ngay=2027-02-06 để xem thử một ngày khác.
const asked = /^(\d{4})-(\d\d)-(\d\d)$/.exec(new URLSearchParams(location.search).get('ngay') ?? '');
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(({ type, value }) => [type, Number(value)]));
export const today = asked ? { year: Number(asked[1]), month: Number(asked[2]), day: Number(asked[3]) } : { year: parts.year, month: parts.month, day: parts.day };
export const dayNumber = julian(today.year, today.month, today.day);
const lunarIn = (days) => {
	const date = new Date(Date.UTC(today.year, today.month - 1, today.day + days));
	return toLunar(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
};
export const lunarToday = lunarIn(0);

// Ngày lễ đang gần: Tết từ 23 tháng Chạp (đưa ông Táo) tới hết mùng bảy (hạ nêu), Trung thu từ mùng tám tới mười sáu tháng tám.
export const feast = (() => {
	const { day, month, year, leap } = lunarToday;
	if (month === 1 && day <= 7) return { key: 'tet', left: 0, year };
	if (month === 8 && !leap && day >= 8 && day <= 16) return { key: 'trungthu', left: Math.max(0, 15 - day), year };
	if (month === 12 && day >= 23) {
		for (let left = 1; left <= 8; left++) {
			const then = lunarIn(left);
			if (then.month === 1 && then.day === 1) return { key: 'tet', left, year: then.year };
		}
	}
	return null;
})();
const STEMS = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const BRANCHES = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
const ANIMALS = ['Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Buffalo', 'Tiger', 'Cat', 'Dragon', 'Snake', 'Horse', 'Goat'];
export const yearName = (year) => [`${STEMS[year % 10]} ${BRANCHES[year % 12]}`, `Year of the ${ANIMALS[year % 12]}`];
