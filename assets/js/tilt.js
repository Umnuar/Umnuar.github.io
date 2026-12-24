import { calm } from './theme.js';

// Độ nghiêng của điện thoại so với tư thế đang cầm, từ -1 tới 1. Tư thế gốc trôi chậm theo tay người xem.
export const tilt = { x: 0, y: 0 };
const LIMIT = 0.42; // radian
const listeners = [];
export const onTilt = (listener) => listeners.push(listener);
const Sensor = window.DeviceOrientationEvent;
const touch = matchMedia('(pointer: coarse)').matches;
let heard = false; // cảm biến đã lên tiếng, kể cả để báo là máy không có

const turned = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
let base = null;
function read({ beta, gamma }) {
	heard = true;
	if (beta === null || gamma === null || calm.matches) return;
	const [b, g] = [(beta * Math.PI) / 180, (gamma * Math.PI) / 180];
	// Tính qua hướng trọng lực để không bị giật khi máy dựng đứng.
	let side = Math.asin(Math.max(-1, Math.min(1, Math.cos(b) * Math.sin(g))));
	let front = Math.atan2(Math.sin(b), Math.cos(b) * Math.cos(g));
	const screenAngle = screen.orientation?.angle ?? 0;
	if (screenAngle === 90) [side, front] = [front, -side];
	else if (screenAngle === 270) [side, front] = [-front, side];
	base ??= { side, front, screenAngle };
	if (base.screenAngle !== screenAngle) base = { side, front, screenAngle };
	base.side += turned(side - base.side) * 0.004;
	base.front += turned(front - base.front) * 0.004;
	const clamp = (value) => Math.max(-1, Math.min(1, turned(value) / LIMIT));
	const [x, y] = [clamp(side - base.side), clamp(front - base.front)];
	if (Math.abs(x - tilt.x) + Math.abs(y - tilt.y) < 0.02) return;
	tilt.x = x;
	tilt.y = y;
	for (const listener of listeners) listener();
}
if (Sensor && touch) addEventListener('deviceorientation', read);
// Lắc mạnh hai nhịp liền nhau.
const shaken = [];
export const onShake = (listener) => shaken.push(listener);
let [peak, rested] = [-1e4, -1e4];
if (window.DeviceMotionEvent && touch)
	addEventListener('devicemotion', ({ acceleration, timeStamp }) => {
		if (calm.matches || Math.hypot(acceleration?.x ?? 0, acceleration?.y ?? 0, acceleration?.z ?? 0) < 15) return;
		const gap = timeStamp - peak;
		if (gap < 90) return;
		peak = timeStamp;
		if (gap > 600 || timeStamp - rested < 1200) return;
		rested = timeStamp;
		for (const listener of shaken) listener();
	});
export const askTilt = async () => (await Sensor.requestPermission()) === 'granted';
// iPhone chỉ cho dùng cảm biến sau khi người xem bấm đồng ý. Máy khác tự gửi số liệu, đợi một chút là biết.
export function whenAskNeeded(ask) {
	if (!Sensor || !touch || calm.matches || typeof Sensor.requestPermission !== 'function') return;
	setTimeout(() => heard || ask(), 1200);
}
