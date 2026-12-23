// Mỗi mùa, mỗi ngày lễ một kiểu trang trí.
// shapes: vật rơi (art.js), back và front là số vật ở hai lớp; fall: px mỗi giây; sway: đưa ngang; spin: xoay; tumble: lật nghiêng;
// upright: giữ thẳng, chỉ chao nhẹ (chim, diều, máy bay giấy).
// Tên hình đi kèm tên màu trong colors.js: 'petal:pink'.
// tree: cành cây (branch.js); piece: hình lớn thay cho cành cây (pieces.js); fireworks: các màu pháo hoa.
const snow = { shapes: ['flake:ice', 'dot:ice', 'star:water', 'dot:ice'], back: 22, front: 3, fall: [18, 36], wind: 6, sway: 14, spin: 16, tumble: 0.45 };
const petals = { back: 16, front: 3, fall: [20, 38], wind: -16, sway: 26, spin: 24, tumble: 0.6 };
const stars = { shapes: ['gem:gold', 'dot:red', 'dot:gold'], back: 9, front: 0, fall: [12, 24], wind: -4, sway: 18, spin: 20, tumble: 0.6, piece: 'star', fireworks: ['gold', 'red', 'yellow'] };
const flowers = { ...petals, shapes: ['petal:pink', 'rose:lotus', 'petal:red', 'dot:gold', 'petal:lotus'], piece: 'bouquet' };
export const LOOKS = {
	xuan: { ...petals, shapes: ['petal:pink', 'petal:lotus', 'blossom:pink', 'petal:pink'], tree: { bloom: ['blossom:pink', 'blossom:lotus', 'blossom:pink'], bud: 'bud:lotus', steps: 5 } },
	ha: { shapes: ['drop:water'], back: 0, front: 22, fall: [0, 0], rain: true, tree: { leaves: ['leaf:green'], steps: 7, dew: true } },
	thu: { shapes: ['leaf:orange', 'leaf:rust', 'leaf:gold'], back: 13, front: 3, fall: [28, 50], wind: -10, sway: 54, spin: 34, tumble: 0.6, tree: { leaves: ['leaf:rust', 'leaf:orange', 'leaf:gold'], steps: 2, droop: true } },
	dong: { ...snow, tree: { steps: 0, snow: true } },
	noel: { ...snow, tree: { steps: 0, needles: true, snow: true, lamps: [['bauble:red', 0, 0.42, 1], ['bell:gold', 1, 0.28, 1.15], ['gemlamp:gold', 1, 0.82, 1], ['bauble:blue', 3, 0.9, 0.72], ['gemlamp:gold', 6, 0.92, 0.7]] } },
	nammoi: { shapes: ['ribbon:red', 'dot:gold', 'gem:gold', 'ribbon:blue', 'ribbon:green', 'dot:pink', 'ribbon:violet'], back: 14, front: 2, fall: [16, 32], wind: -5, sway: 26, spin: 46, tumble: 0.9, fireworks: ['gold', 'red', 'blue', 'green', 'violet', 'lotus', 'water', 'orange'] },
	tet: { ...petals, shapes: ['round:yellow', 'petal:pink', 'mai:yellow', 'petal:lotus'], tree: { bloom: ['blossom:pink', 'mai:yellow'], bud: 'bud:lotus', steps: 5, lamps: [['lantern:red', 0, 0.42, 1], ['lantern:red', 1, 0.3, 1.2], ['lantern:red', 1, 0.86, 0.78]] } },
	phunu83: flowers,
	gioto: { shapes: ['lac:bronze', 'lac:gold'], back: 9, front: 1, fall: [-5, 5], wind: -46, sway: 10, spin: 0, tumble: 0.12, upright: true, piece: 'drum' },
	thongnhat: stars,
	thieunhi: { shapes: ['plane:blue', 'bubble:water', 'kite:red', 'bubble:lotus', 'plane:yellow', 'kite:green', 'bubble:violet'], back: 11, front: 1, fall: [-8, 4], wind: -38, sway: 20, spin: 0, tumble: 0.25, upright: true, piece: 'kite' },
	vulan: { ...petals, shapes: ['lotus:lotus', 'dot:gold', 'lotus:pink'], back: 12, front: 2, fall: [14, 28], piece: 'lotus' },
	quockhanh: stars,
	trungthu: { shapes: ['leaf:gold', 'dot:gold', 'leaf:orange'], back: 9, front: 1, fall: [22, 40], wind: -10, sway: 44, spin: 30, tumble: 0.6, moon: true, tree: { leaves: ['leaf:green', 'leaf:gold'], steps: 3, droop: true, lamps: [['starlamp:red', 0, 0.44, 1.05], ['starlamp:red', 1, 0.34, 1.35], ['starlamp:red', 1, 0.9, 0.8]] } },
	phunu2010: flowers,
	nhagiao: { ...petals, shapes: ['page:ivory', 'petal:red', 'page:ivory', 'petal:pink'], back: 13, front: 2, tree: { bloom: ['rose:red', 'rose:red', 'rose:lotus'], bud: 'bud:red', leaves: ['leaf:green'], steps: 5 } }
};
