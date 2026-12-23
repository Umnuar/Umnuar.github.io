// Mỗi mùa, mỗi ngày lễ một kiểu trang trí.
// shapes: vật rơi (art.js), back và front là số vật ở hai lớp; fall: px mỗi giây; sway: đưa ngang; spin: xoay; tumble: lật nghiêng;
// upright: giữ thẳng, chỉ chao nhẹ (chim, diều, máy bay giấy).
// tree: cành cây (branch.js); piece: hình lớn thay cho cành cây (pieces.js); fireworks: có pháo hoa.
const snow = { back: 22, front: 3, fall: [18, 36], wind: 6, sway: 14, spin: 16, tumble: 0.45 };
const petals = { back: 16, front: 3, fall: [20, 38], wind: -16, sway: 26, spin: 24, tumble: 0.6 };
const stars = { shapes: ['gem', 'dot', 'dot'], back: 9, front: 0, fall: [12, 24], wind: -4, sway: 18, spin: 20, tumble: 0.6, piece: 'star', fireworks: true };
const flowers = { ...petals, shapes: ['petal', 'rose', 'petal', 'dot'], piece: 'bouquet' };
export const LOOKS = {
	xuan: { ...petals, shapes: ['petal', 'petal', 'blossom', 'petal'], tree: { bloom: ['blossom'], steps: 5 } },
	ha: { shapes: ['drop'], back: 0, front: 22, fall: [0, 0], rain: true, tree: { leaves: true, steps: 7, dew: true } },
	thu: { shapes: ['leaf'], back: 13, front: 3, fall: [28, 50], wind: -10, sway: 54, spin: 34, tumble: 0.6, tree: { leaves: true, steps: 2, droop: true } },
	dong: { ...snow, shapes: ['flake', 'dot', 'star', 'dot'], tree: { steps: 0, snow: true } },
	noel: { ...snow, shapes: ['flake', 'dot', 'star', 'dot'], tree: { steps: 0, needles: true, snow: true, lamps: [['bauble', 0, 0.42, 1], ['bell', 1, 0.28, 1.15], ['gemlamp', 1, 0.82, 1], ['bauble', 3, 0.9, 0.72], ['gemlamp', 6, 0.92, 0.7]] } },
	nammoi: { shapes: ['ribbon', 'dot', 'gem', 'ribbon'], back: 14, front: 2, fall: [16, 32], wind: -5, sway: 26, spin: 46, tumble: 0.9, fireworks: true },
	tet: { ...petals, shapes: ['round', 'petal', 'mai', 'round'], tree: { bloom: ['blossom', 'mai'], steps: 5, lamps: [['lantern', 0, 0.42, 1], ['lantern', 1, 0.3, 1.2], ['lantern', 1, 0.86, 0.78]] } },
	phunu83: flowers,
	gioto: { shapes: ['lac'], back: 9, front: 1, fall: [-5, 5], wind: -46, sway: 10, spin: 0, tumble: 0.12, upright: true, piece: 'drum' },
	thongnhat: stars,
	thieunhi: { shapes: ['plane', 'bubble', 'kite', 'bubble'], back: 11, front: 1, fall: [-8, 4], wind: -38, sway: 20, spin: 0, tumble: 0.25, upright: true, piece: 'kite' },
	vulan: { ...petals, shapes: ['lotus', 'dot', 'lotus'], back: 12, front: 2, fall: [14, 28], piece: 'lotus' },
	quockhanh: stars,
	trungthu: { shapes: ['leaf', 'dot'], back: 9, front: 1, fall: [22, 40], wind: -10, sway: 44, spin: 30, tumble: 0.6, moon: true, tree: { leaves: true, steps: 3, droop: true, lamps: [['starlamp', 0, 0.44, 1.05], ['starlamp', 1, 0.34, 1.35], ['starlamp', 1, 0.9, 0.8]] } },
	phunu2010: flowers,
	nhagiao: { ...petals, shapes: ['page', 'petal', 'page', 'petal'], back: 13, front: 2, tree: { bloom: ['rose'], leaves: true, steps: 5 } }
};
