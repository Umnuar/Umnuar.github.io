import { byId, plain, t } from './theme.js';
import { SITE, play } from './sound.js';

// Hai phần dùng thử đầu lấy dữ liệu và giọng đọc thẳng từ hai trang thật.
const make = (tag, text, attributes = {}) => {
	const element = document.createElement(tag);
	element.textContent = text;
	for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
	return element;
};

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
			result.replaceChildren(make('p', t('Chưa tải được từ điển. Kiểm tra mạng rồi thử lại.', 'The dictionary did not load. Check your connection and try again.')));
			return;
		}
		if (!text.trim()) return result.replaceChildren(make('p', t('Gõ một từ tiếng Việt, có dấu hay không đều được.', 'Type a Vietnamese word, with or without accents.')));
		const entry = search(text);
		if (!entry) {
			const line = make('p', t('Phần dùng thử chưa có từ này. ', 'This word is not in the demo. '));
			line.append(make('a', t('Mở từ điển để dịch cả câu', 'Open the dictionary to translate whole sentences'), { href: `${SITE}/xodang/` }));
			return result.replaceChildren(line);
		}
		const [source, target, sound, voice, from, to] = entry;
		const big = make('p', '', { class: 'big' });
		big.append(make('span', target, { lang: 'sed' }));
		if (voice) {
			const button = make('button', '', { type: 'button', class: 'listen', 'aria-label': t(`Nghe ${target}`, `Listen to ${target}`) });
			button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-sound" /></svg>';
			button.addEventListener('click', () => play(`${SITE}/xodang/audio/${voice}.webm`, button));
			big.append(button);
		}
		const lines = [big, make('p', t(`${source}, đọc là ${sound || target}`, `Vietnamese: ${source}`), { class: 'soft' })];
		if (from && to && !from.includes('|') && !from.startsWith('(')) {
			const example = make('p', '', { class: 'example' });
			example.append(make('span', to, { lang: 'sed' }), make('br', ''), make('span', from, { class: 'soft', lang: 'vi' }));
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
			field.value = chip.dataset.word ?? chip.textContent;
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
		submit.textContent = t('Kiểm tra', 'Check');
		count.textContent = t(`Câu ${index + 1} trên ${LINES.length}`, `Sentence ${index + 1} of ${LINES.length}`);
		result.replaceChildren(make('p', t('Bấm nghe, rồi gõ lại câu bạn nghe được. Không cần viết hoa hay chấm câu.', 'Press Listen, then type the sentence you hear. Capitals and punctuation don’t matter.')));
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
			else line.append(make('span', '•'.repeat(raw.length), { class: 'soft', 'aria-label': t('từ còn ẩn', 'hidden word') }));
		});
		const last = index === LINES.length - 1;
		const note = passed
			? t(meaning, 'Every word is right.')
			: right === wanted.length
				? t('Đủ câu rồi, nhưng bạn gõ dư từ ở cuối.', 'That is the whole sentence, but there are extra words at the end.')
				: t(`Đúng ${right} từ đầu. Từ gạch chân là chỗ cần sửa.`, `${right} right so far. Fix the underlined word.`);
		result.replaceChildren(line, make('p', note, { class: 'soft' }));
		if (!passed) return;
		field.readOnly = true;
		submit.textContent = last ? t('Làm lại từ đầu', 'Start over') : t('Câu tiếp', 'Next');
		if (last) {
			const more = make('p', t('Xong bốn câu đầu. ', 'That was the first four sentences. '));
			more.append(make('a', t('Học tiếp 26 bài ở Học Mây', 'See all 26 lessons on Học Mây'), { href: `${SITE}/hoc-may/exercises/` }));
			result.append(more);
		}
	});
	dictation.hidden = false;
	start();
}

// Trả lời một câu ngắn. Cách so giống Real Exam: so giá trị, nên 1,5 hay 1.5 hay 3/2 là một.
const exam = byId('try-exam');
{
	const KEY = 1.5;
	const field = exam.querySelector('input');
	const result = exam.querySelector('.answer');
	const value = (text) => {
		const [, top, bottom = '1'] = /^([+-]?\d*\.?\d+)(?:\/(\d*\.?\d+))?$/.exec(text.replace(/[−–]/g, '-').replace(/\s+/g, '').replace(',', '.').replace(/\.$/, '')) ?? [];
		return Number(top) / Number(bottom);
	};
	const mark = () => {
		const blank = !field.value.trim();
		const right = Math.abs(value(field.value) - KEY) < 1e-9;
		const verdict = blank ? t('Bỏ trống, 0 điểm', 'Blank, 0 points') : right ? t('Đúng, 0,5 điểm', 'Correct, 0.5 points') : t('Sai, 0 điểm', 'Wrong, 0 points');
		const note = right ? t('Real Exam so giá trị, nên 1,5 hay 1.5 hay 3/2 đều được điểm.', 'Real Exam compares values, so 1.5, 1,5 and 3/2 all score.') : t('Đáp án là 1,5. Viết cách nào cũng được, miễn là đúng giá trị.', 'The answer is 1.5. Any way of writing it works, as long as the value is right.');
		result.replaceChildren(make('p', verdict, { class: 'big' }), make('p', note, { class: 'soft' }));
	};
	field.addEventListener('input', mark);
	exam.addEventListener('submit', (event) => {
		event.preventDefault();
		mark();
	});
	for (const chip of exam.querySelectorAll('.chips button')) {
		chip.addEventListener('click', () => {
			field.value = chip.textContent;
			mark();
		});
	}
	exam.hidden = false;
	mark();
}
