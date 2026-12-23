import { byId, plain } from './theme.js';
import { showToast } from './glass.js';

// Hai phần dùng thử lấy dữ liệu và giọng đọc thẳng từ hai trang thật.
const SITE = 'https://umnuar.github.io';
const make = (tag, text, attributes = {}) => {
	const element = document.createElement(tag);
	element.textContent = text;
	for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
	return element;
};
const audio = new Audio();
let playing = null;
function play(url, button) {
	const quiet = () => {
		playing?.classList.remove('playing');
		playing = null;
	};
	quiet();
	playing = button;
	button.classList.add('playing');
	audio.onended = quiet;
	audio.src = url;
	audio.play().catch((error) => {
		if (error.name === 'AbortError') return;
		quiet();
		showToast('Chưa phát được giọng đọc', false);
	});
}

// Tra một từ tiếng Việt sang tiếng Xơ Đăng.
const word = byId('try-word');
{
	const field = word.querySelector('input');
	const result = word.querySelector('.answer');
	let entries = null; // [tiếng Việt, tiếng Xơ Đăng, cách đọc, mã giọng đọc, câu Việt, câu Xơ Đăng]
	let loading = null;

	const load = () =>
		(loading ??= Promise.all(
			['words', 'phrases'].map(async (name) => {
				const reply = await fetch(`${SITE}/xodang/data/${name}.json`);
				if (!reply.ok) throw new Error(reply.status);
				return reply.json();
			})
		)
			.then((parts) => {
				entries = parts.flat().filter((entry) => entry[0] && entry[1]).map((entry) => ({ entry, exact: entry[0].toLowerCase().normalize('NFC'), bare: plain(entry[0]) }));
			})
			.catch(() => {
				loading = null;
				entries = null;
			}));

	function search(text) {
		const exact = text.toLowerCase().normalize('NFC').trim();
		const bare = plain(text);
		const inside = ` ${bare} `;
		const tests = [(e) => e.exact === exact, (e) => e.bare === bare, (e) => e.exact.startsWith(`${exact} `), (e) => ` ${e.bare} `.includes(inside), (e) => bare.length > 1 && e.bare.startsWith(bare)];
		for (const test of tests) {
			const found = entries.filter(test).sort((a, b) => a.bare.length - b.bare.length)[0];
			if (found) return found.entry;
		}
		return null;
	}
	function show() {
		const text = field.value;
		if (!entries) {
			result.replaceChildren(make('p', 'Chưa tải được từ điển. Kiểm tra mạng rồi thử lại.'));
			return;
		}
		if (!text.trim()) return result.replaceChildren(make('p', 'Gõ một từ tiếng Việt, có dấu hay không đều được.'));
		const entry = search(text);
		if (!entry) {
			const line = make('p', 'Phần dùng thử chưa có từ này. ');
			line.append(make('a', 'Mở từ điển để dịch cả câu', { href: `${SITE}/xodang/` }));
			return result.replaceChildren(line);
		}
		const [source, target, sound, voice, from, to] = entry;
		const big = make('p', '', { class: 'big' });
		big.append(make('span', target, { lang: 'sed' }));
		if (voice) {
			const button = make('button', '', { type: 'button', class: 'listen', 'aria-label': `Nghe ${target}` });
			button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-sound" /></svg>';
			button.addEventListener('click', () => play(`${SITE}/xodang/audio/${voice}.webm`, button));
			big.append(button);
		}
		const lines = [big, make('p', `${source}, đọc là ${sound || target}`, { class: 'soft' })];
		if (from && to && !from.includes('|') && !from.startsWith('(')) {
			const example = make('p', '', { class: 'example' });
			example.append(make('span', to, { lang: 'sed' }), make('br', ''), make('span', from, { class: 'soft' }));
			lines.push(example);
		}
		result.replaceChildren(...lines);
	}
	const answer = async () => {
		await load();
		show();
	};
	field.addEventListener('input', answer);
	word.addEventListener('submit', (event) => {
		event.preventDefault();
		answer().then(() => result.querySelector('.listen')?.click());
	});
	for (const chip of word.querySelectorAll('.chips button')) {
		chip.addEventListener('click', () => {
			field.value = chip.textContent;
			answer();
		});
	}
	word.hidden = false;
	// Chỉ tải dữ liệu khi người xem sắp cuộn tới.
	new IntersectionObserver(([entry], observer) => {
		if (!entry.isIntersecting) return;
		observer.disconnect();
		answer();
	}, { rootMargin: '800px' }).observe(word);
}

// Nghe một câu tiếng Anh rồi chép lại. Cách chấm giống Học Mây: dừng ở từ sai đầu tiên, hé lộ từ đó, che phần sau.
const dictation = byId('try-listen');
{
	const LINES = [
		['It snowed all day today.', 'Hôm nay tuyết rơi suốt cả ngày.'],
		['Our garden is white.', 'Khu vườn nhà tôi trắng xóa.'],
		['My cat is at the door.', 'Mèo của tôi đang ở cửa.'],
		['I open the door.', 'Tôi mở cửa.']
	];
	const field = dictation.querySelector('input');
	const result = dictation.querySelector('.answer');
	const listen = dictation.querySelector('.listen');
	const count = dictation.querySelector('.count');
	const submit = dictation.querySelector('[type="submit"]');
	let index = 0;
	let passed = false;

	const words = (text) => text.trim().split(/\s+/).map((raw) => ({ raw, key: raw.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, '') })).filter(({ key }) => key);
	const start = () => {
		passed = false;
		field.value = '';
		field.readOnly = false;
		submit.textContent = 'Kiểm tra';
		count.textContent = `Câu ${index + 1} trên ${LINES.length}`;
		result.replaceChildren(make('p', 'Bấm nghe, rồi gõ lại câu bạn nghe được. Không cần viết hoa hay chấm câu.'));
	};
	const hear = () => play(`${SITE}/hoc-may/dictation/1/${index + 1}.mp3`, listen);
	listen.addEventListener('click', () => {
		hear();
		if (!passed) field.focus();
	});
	dictation.addEventListener('submit', (event) => {
		event.preventDefault();
		if (passed) {
			index = (index + 1) % LINES.length;
			start();
			hear();
			field.focus();
			return;
		}
		const [sentence, meaning] = LINES[index];
		const typed = words(field.value);
		if (!typed.length) return hear();
		const wanted = words(sentence);
		let right = 0;
		while (right < typed.length && right < wanted.length && typed[right].key === wanted[right].key) right++;
		passed = right === wanted.length && right === typed.length;
		const line = make('p', '', { class: 'big', lang: 'en' });
		wanted.forEach(({ raw }, i) => {
			if (i) line.append(' ');
			if (i < right) line.append(make('span', raw));
			else if (i === right) line.append(make('mark', raw));
			else line.append(make('span', '•'.repeat(raw.length), { class: 'soft', 'aria-label': 'từ còn ẩn' }));
		});
		const last = index === LINES.length - 1;
		const note = passed ? meaning : right === wanted.length ? 'Đủ câu rồi, nhưng bạn gõ dư từ ở cuối.' : `Đúng ${right} từ đầu. Từ gạch chân là chỗ cần sửa.`;
		result.replaceChildren(line, make('p', note, { class: 'soft' }));
		if (!passed) return;
		field.readOnly = true;
		submit.textContent = last ? 'Làm lại từ đầu' : 'Câu tiếp';
		if (last) {
			const more = make('p', 'Xong bốn câu đầu. ');
			more.append(make('a', 'Học tiếp 26 bài ở Học Mây', { href: `${SITE}/hoc-may/exercises/` }));
			result.append(more);
		}
	});
	dictation.hidden = false;
	start();
}
