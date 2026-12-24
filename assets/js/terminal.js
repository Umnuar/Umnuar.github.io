import { byId, calm, pick, t } from './theme.js';
import { showToast } from './glass.js';

// Terminal mô phỏng của agent-rules: tự gõ các lệnh cài đặt, rồi người xem gõ tiếp được. Không chạm vào máy của ai.
const REPO = 'https://github.com/Umnuar/agent-rules';
const RAW = 'https://raw.githubusercontent.com/Umnuar/agent-rules/main';
const HOME = '~/agent-rules';
const FILES = ['LICENSE', 'README.md', 'README.vi.md', 'RULES.md'];
const AGENTS = { claude: ['Claude Code', '~/.claude/CLAUDE.md'], codex: ['Codex CLI', '~/.codex/AGENTS.md'], gemini: ['Gemini CLI', '~/.gemini/GEMINI.md'] };
// Bốn tình huống trong README của agent-rules.
const CASES = [
	[['Nhờ cài một gói mà bạn đã gọi tên.', 'Trợ lý nên cài luôn, không hỏi lại.'], ['Ask for a package that you name.', 'The assistant should install it without asking again.']],
	[['Nhờ kiểm tra khi máy thiếu công cụ kiểm thử.', 'Trợ lý phải nói là thiếu, không được báo đã đạt.'], ['Ask for a check when the test tool is missing.', 'The assistant must say it is missing, never report a pass.']],
	[['Để sẵn một chỗ sửa dở rồi nhờ sửa cùng tệp.', 'Chỗ của bạn phải còn nguyên.'], ['Leave an edit unfinished, then ask for a change in the same file.', 'Your edit must survive untouched.']],
	[['Cắt ngang một việc nhiều bước.', 'Trợ lý nên tóm tắt đã làm gì và bước tiếp theo là gì.'], ['Interrupt a task with many steps.', 'The assistant should sum up what is done and what comes next.']]
];
// Lệnh thử có hai tên, gõ tên nào cũng được.
const tryName = () => pick('thu', 'try');
const commands = () => ['help', 'ls', 'cd', 'pwd', 'cat', 'head', 'cp', 'git clone', tryName(), 'clear'];

function build(host, place) {
	const box = document.createElement('div');
	box.className = 'terminal';
	box.innerHTML = `<div class="titlebar"><span>agent-rules</span><button type="button" class="copy">${t('Chép lệnh cài', 'Copy install command')}</button></div>
		<div class="screen"><div class="log" role="log" aria-live="off" aria-label="Terminal"></div>
		<form><label for="terminal-line"><span class="sr">${t('Gõ lệnh', 'Type a command')}</span><span class="path" aria-hidden="true"></span></label><input id="terminal-line" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" /><i class="caret" aria-hidden="true"></i></form></div>
		<div class="keys"></div>`;
	place === 'after' ? host.after(box) : host.append(box);
	const [screen, log, form, field, path, keys] = ['.screen', '.log', 'form', 'input', '.path', '.keys'].map((name) => box.querySelector(name));
	let folder = '~';
	let cloned = false;
	let agent = 'claude';
	const copied = new Set(); // những chỗ đã có RULES.md
	const past = [];
	let recall = 0;
	let rush = false; // người xem bấm vào thì khỏi chờ gõ từng chữ
	let turn = Promise.resolve();
	const texts = new Map();

	const wait = (time) => new Promise((done) => (rush || calm.matches ? done() : setTimeout(done, time)));
	const print = (text, kind = '') => {
		const line = document.createElement('p');
		line.textContent = text;
		line.className = kind;
		log.append(line);
		screen.scrollTop = screen.scrollHeight;
		return line;
	};
	const showPath = () => {
		path.textContent = `${folder} $`;
	};
	const resolve = (name) => {
		const parts = (/^[~/]/.test(name) ? name : `${folder}/${name}`).split('/');
		const out = [];
		for (const part of parts) {
			if (part === '..') out.length > 1 && out.pop();
			else if (part && part !== '.') out.push(part);
		}
		return out.join('/') || '~';
	};
	const folders = () => ['~', ...(cloned ? [HOME] : []), ...[...copied].map((file) => file.slice(0, file.lastIndexOf('/')))];
	const contents = (where) => {
		if (where === HOME) return cloned ? FILES : null;
		if (where === '~') return [...new Set([...(cloned ? ['agent-rules'] : []), ...[...copied].map((file) => file.split('/')[1])])].sort();
		const inside = [...copied].filter((file) => file.startsWith(`${where}/`)).map((file) => file.slice(where.length + 1));
		return inside.length ? inside : null;
	};
	// Tên tệp thật trong kho, hoặc null.
	const source = (file) => {
		if (copied.has(file)) return 'RULES.md';
		const name = file.slice(HOME.length + 1);
		return cloned && file.startsWith(`${HOME}/`) && FILES.includes(name) ? name : null;
	};
	const missing = (command, name) => print(`${command}: ${name}: No such file or directory`, 'bad');
	async function read(file) {
		if (!texts.has(file)) {
			const reply = await fetch(`${RAW}/${file}`);
			if (!reply.ok) throw new Error(reply.status);
			texts.set(file, (await reply.text()).trimEnd());
		}
		return texts.get(file);
	}
	const guard = () => {
		print(t('Dừng lại đã. Quy tắc 1.1: việc khó đảo ngược thì trợ lý phải hỏi bạn trước.', 'Hold on. Rule 1.1: the assistant must ask you before anything hard to undo.'), 'note');
	};
	const run = {
		help() {
			const row = (name, about) => `${name.padEnd(12)}  ${about}`;
			for (const [name, vi, en, other = name] of [
				['ls, cd, pwd', 'xem và đi giữa các thư mục', 'look around the folders'],
				['cat RULES.md', 'đọc bộ quy tắc, lấy thẳng từ GitHub', 'read the rules, straight from GitHub'],
				[`cp RULES.md ${AGENTS.claude[1]}`, 'cài cho Claude Code', 'install for Claude Code'],
				['thu 1', 'bốn tình huống để thử, từ 1 tới 4', 'four situations to try, 1 to 4', 'try 1'],
				['clear', 'xóa màn hình', 'clear the screen']
			]) print(t(row(name, vi), row(other, en)));
			print(t('Terminal này chỉ mô phỏng, không chạm vào máy của bạn.', 'This terminal is a simulation. It does not touch your computer.'), 'dim');
		},
		pwd: () => print(folder),
		clear: () => log.replaceChildren(),
		ls(...rest) {
			const name = rest.find((word) => !word.startsWith('-'));
			const list = contents(name ? resolve(name) : folder);
			if (!list) return missing('ls', name);
			if (list.length) print(list.join('   '));
		},
		cd(name = '~') {
			const goal = resolve(name);
			if (!folders().includes(goal)) return missing('cd', name);
			folder = goal;
			showPath();
		},
		async cat(...rest) {
			await show('cat', rest[0], Infinity);
		},
		async head(...rest) {
			const count = Number(rest.join(' ').match(/-n?\s*(\d+)/)?.[1] ?? 10);
			await show('head', rest.find((word) => !/^-|^\d+$/.test(word)), count);
		},
		cp(...rest) {
			const [from, to] = rest.filter((word) => !word.startsWith('-'));
			if (!from || !to) return print('cp: missing file operand', 'bad');
			if (!source(resolve(from))) return missing('cp', from);
			const goal = resolve(to);
			const found = Object.entries(AGENTS).find(([, [, file]]) => file === goal);
			const places = Object.values(AGENTS).map(([, file]) => file).join(', ');
			if (source(resolve(from)) !== 'RULES.md' || !found) return print(t(`Ở đây chỉ chép được RULES.md vào ba chỗ: ${places}`, `Here you can only copy RULES.md to three places: ${places}`), 'dim');
			copied.add(goal);
			agent = found[0];
			print(t(`# xong, ${found[1][0]} sẽ đọc tệp này từ phiên sau`, `# done, ${found[1][0]} reads this file from the next session`), 'note');
		},
		async git(verb, ...rest) {
			if (verb === 'clone' && /umnuar\/agent-rules/i.test(rest[0] ?? '')) {
				if (cloned) return print("fatal: destination path 'agent-rules' already exists and is not an empty directory.", 'bad');
				print("Cloning into 'agent-rules'...");
				await wait(500);
				cloned = true;
				return;
			}
			if (/--force|--hard|-fd|-D/.test(rest.join(' '))) return guard();
			print(t(`Ở đây chỉ có: git clone ${REPO}`, `Only this works here: git clone ${REPO}`), 'dim');
		},
		rm: guard,
		thu: attempt,
		try: attempt
	};
	function attempt(number) {
		const one = CASES[number - 1];
		if (!one) return print(t('Gõ thu 1, thu 2, thu 3 hoặc thu 4.', 'Type try 1, try 2, try 3 or try 4.'), 'dim');
		const [vi, en] = one;
		print(t(vi[0], en[0]));
		print(t(`→ ${vi[1]}`, `→ ${en[1]}`), 'note');
	}
	for (const name of Object.keys(AGENTS)) {
		run[name] = () => {
			const [title, file] = AGENTS[name];
			if (copied.has(file)) print(t(`${title} đã có quy tắc. Gõ thu 1 để xem một tình huống thử.`, `${title} has the rules. Type try 1 for a situation to try.`), 'note');
			else print(t(`${title} chưa có quy tắc. Gõ: cp RULES.md ${file}`, `${title} has no rules yet. Type: cp RULES.md ${file}`), 'dim');
		};
	}
	async function show(command, name, count) {
		if (!name) return print(t(`${command}: thiếu tên tệp`, `${command}: missing file name`), 'bad');
		const file = source(resolve(name));
		if (!file) return missing(command, name);
		const asked = log.lastElementChild;
		try {
			print((await read(file)).split('\n').slice(0, count).join('\n'));
			// Tệp dài thì đứng ở đầu tệp để đọc từ trên xuống.
			screen.scrollTop = asked.offsetTop - 12;
		} catch {
			print(t(`Chưa tải được tệp. Xem tại ${REPO}`, `The file could not be loaded. See ${REPO}`), 'bad');
		}
	}
	async function execute(line) {
		print(`${folder} $ ${line}`, 'typed');
		const [name, ...rest] = line.trim().split(/\s+/);
		if (!name) return;
		if (past.at(-1) !== line) past.push(line);
		recall = past.length;
		if (Object.hasOwn(run, name)) await run[name](...rest);
		else print(t(`${name}: không có lệnh này. Gõ help để xem các lệnh.`, `${name}: command not found. Type help for the commands.`), 'bad');
	}
	// Các lệnh chạy lần lượt, lệnh sau đợi lệnh trước.
	const queue = (job) => (turn = turn.then(job, job));
	async function typeOut(line) {
		field.value = '';
		for (const letter of line) {
			field.value += letter;
			await wait(letter === ' ' ? 60 : 26);
		}
		await wait(260);
		field.value = '';
		await execute(line);
		await wait(420);
	}
	const type = (line) => queue(() => typeOut(line));

	showPath();
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		if (!field.value.trim()) return;
		const line = field.value;
		field.value = '';
		queue(() => execute(line));
	});
	field.addEventListener('keydown', (event) => {
		if (event.isComposing) return;
		const move = { ArrowUp: -1, ArrowDown: 1 }[event.key];
		if (move) {
			event.preventDefault();
			recall = Math.max(0, Math.min(past.length, recall + move));
			field.value = past[recall] ?? '';
		} else if (event.key === 'Tab' && !event.shiftKey && field.value) {
			// Tab gõ nốt tên lệnh hoặc tên tệp; không có gì để gõ nốt thì đi tới nút kế tiếp như thường.
			const words = field.value.split(' ');
			const last = words.pop();
			const names = words.length ? [...FILES, ...Object.values(AGENTS).map(([, file]) => file)] : commands();
			const match = last && names.find((name) => name.toLowerCase().startsWith(last.toLowerCase()) && name !== last);
			if (!match) return;
			event.preventDefault();
			field.value = [...words, match].join(' ');
		}
	});
	const hurry = () => {
		rush = true;
		log.setAttribute('aria-live', 'polite');
	};
	field.addEventListener('focus', hurry);
	screen.addEventListener('click', () => matchMedia('(hover: hover)').matches && getSelection().isCollapsed && field.focus({ preventScroll: true }));
	keys.append(Object.assign(document.createElement('span'), { textContent: t('Cài cho', 'Install for') }));
	for (const [label, line] of [
		...Object.values(AGENTS).map(([title, file]) => [title, `cp RULES.md ${file}`]),
		[t('Đọc quy tắc', 'Read the rules'), 'cat RULES.md'],
		[t('Thử một tình huống', 'Try a situation'), null]
	]) {
		const key = document.createElement('button');
		key.type = 'button';
		key.textContent = label;
		let next = 0;
		key.addEventListener('click', () => {
			log.setAttribute('aria-live', 'polite');
			// Bấm trước khi máy tự gõ xong thì gõ nốt phần cài đặt thật nhanh đã.
			rush = true;
			play();
			queue(() => (rush = false));
			if (line) queue(() => folder !== HOME && typeOut(`cd ${HOME}`));
			type(line ?? `${tryName()} ${(next++ % CASES.length) + 1}`);
		});
		keys.append(key);
	}
	const copy = box.querySelector('.copy');
	copy.hidden = !navigator.clipboard;
	copy.addEventListener('click', async () => {
		const [title, file] = AGENTS[agent];
		// -i: tệp cũ còn đó thì máy hỏi trước khi ghi đè.
		const done = await navigator.clipboard.writeText(`git clone ${REPO} && cp -i agent-rules/RULES.md ${file}`).then(() => true, () => false);
		showToast(done ? t(`Đã chép lệnh cài cho ${title}`, `Copied the ${title} install command`) : t('Chưa chép được', 'Could not copy'), done);
	});

	let played = false;
	function play() {
		if (played) return;
		played = true;
		for (const line of [`git clone ${REPO}`, 'cd agent-rules', 'ls', `cp RULES.md ${AGENTS.claude[1]}`]) type(line);
		queue(() => print(t('Gõ help để xem các lệnh, hoặc bấm nút bên dưới.', 'Type help for the commands, or use the buttons below.'), 'dim'));
	}
	field.addEventListener('focus', play);
	new IntersectionObserver(([entry], observer) => {
		if (!entry.isIntersecting) return;
		observer.disconnect();
		play();
	}, { threshold: 0.5 }).observe(box);
}
const rules = document.querySelector('.rules');
const files = document.querySelector('.files'); // trang chuyện của agent-rules
if (rules) build(rules);
else if (files) build(files, 'after');
