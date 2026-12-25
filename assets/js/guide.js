import { onLanguage, t } from './theme.js';
import { showToast } from './glass.js';

// Trang giới thiệu: mỗi dự án một thẻ hướng dẫn, và nút chép bên cạnh từng khối lệnh.
// Không có JavaScript thì các hướng dẫn nằm nối nhau, thẻ là liên kết tới từng phần.
const guide = document.querySelector('.guide');

if (guide) {
	const list = guide.querySelector('.projects');
	const tabs = [...list.querySelectorAll('a')];
	const panelOf = (tab) => document.getElementById(tab.hash.slice(1));
	const name = () => list.setAttribute('aria-label', t('Chọn dự án', 'Choose a project'));
	list.setAttribute('role', 'tablist');
	name();
	onLanguage(name);
	for (const tab of tabs) {
		tab.id = `tab-${tab.hash.slice(1)}`;
		tab.setAttribute('role', 'tab');
		tab.setAttribute('aria-controls', tab.hash.slice(1));
		const panel = panelOf(tab);
		panel.setAttribute('role', 'tabpanel');
		panel.setAttribute('aria-labelledby', tab.id);
	}
	const open = (chosen) => {
		for (const tab of tabs) {
			tab.setAttribute('aria-selected', String(tab === chosen));
			tab.tabIndex = tab === chosen ? 0 : -1;
			panelOf(tab).hidden = tab !== chosen;
		}
	};
	const press = (tab) => {
		open(tab);
		history.replaceState(history.state, '', tab.hash);
		// Đang đọc giữa một hướng dẫn dài thì đưa về đầu hướng dẫn mới.
		if (guide.getBoundingClientRect().top < 0) guide.scrollIntoView({ behavior: 'instant' });
	};
	list.addEventListener('click', (event) => {
		const tab = event.target.closest('a');
		if (!tab || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		press(tab);
	});
	list.addEventListener('keydown', (event) => {
		const at = tabs.indexOf(event.target);
		const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
		if (at < 0 || to === undefined) return;
		event.preventDefault();
		const tab = tabs[(to + tabs.length) % tabs.length];
		press(tab);
		tab.focus({ preventScroll: true });
	});
	// Mở thẳng một dự án từ trang khác, ví dụ gioi-thieu/#setup-hoc-may.
	const follow = () => {
		const tab = tabs.find(({ hash }) => hash === location.hash);
		if (tab) open(tab);
		return tab;
	};
	if (!follow()) open(tabs[0]);
	else {
		// Trình duyệt tự cuộn tới hướng dẫn, khuất mất hàng thẻ phía trên, rồi phông chữ tải xong lại đẩy trang lệch đi.
		// Giữ phần này ở đầu màn hình cho tới khi trang yên, hoặc người xem bắt đầu tự cuộn.
		const stay = () => guide.scrollIntoView({ behavior: 'instant' });
		const watch = new ResizeObserver(stay);
		const stop = () => {
			watch.disconnect();
			removeEventListener('scroll', stay);
			for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) removeEventListener(type, stop);
		};
		watch.observe(document.body);
		addEventListener('scroll', stay, { passive: true });
		for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, stop, { passive: true });
		const calmDown = () => document.fonts.ready.then(() => setTimeout(stop, 400));
		if (document.readyState === 'complete') calmDown();
		else addEventListener('load', calmDown, { once: true });
	}
	addEventListener('hashchange', () => follow() && guide.scrollIntoView());
}

// Lệnh đổi theo hệ điều hành. Đoán theo máy đang mở, chọn rồi thì nhớ. Điện thoại thì hiện Windows trước.
const switches = [...document.querySelectorAll('.systems')];
if (switches.length) {
	const KEY = 'umnuar-os';
	const names = ['windows', 'macos', 'linux'];
	const blocks = [...document.querySelectorAll('[data-os]')];
	const platform = navigator.userAgentData?.platform || navigator.platform;
	const guess = /mac/i.test(platform) && !navigator.maxTouchPoints ? 'macos' : /linux/i.test(platform) && !/Android/.test(navigator.userAgent) ? 'linux' : 'windows';
	let saved = null;
	try {
		saved = localStorage.getItem(KEY);
	} catch {}
	const show = (system) => {
		for (const block of blocks) block.hidden = !block.dataset.os.split(' ').includes(system);
		for (const group of switches) for (const button of group.children) button.setAttribute('aria-pressed', String(button.value === system));
	};
	document.documentElement.classList.add('choosing');
	show(names.includes(saved) ? saved : guess);
	for (const group of switches) {
		group.hidden = false;
		group.addEventListener('click', ({ target }) => {
			if (!names.includes(target.value)) return;
			// Lệnh ở phần trên dài ngắn khác nhau, nên giữ phần đang đọc đứng yên.
			const part = group.closest('.part');
			const before = part.getBoundingClientRect().top;
			show(target.value);
			scrollBy({ top: part.getBoundingClientRect().top - before, behavior: 'instant' });
			try {
				localStorage.setItem(KEY, target.value);
			} catch {}
		});
	}
}

if (navigator.clipboard) {
	for (const block of document.querySelectorAll('.cmd')) {
		const button = document.createElement('button');
		button.type = 'button';
		button.textContent = t('Chép', 'Copy');
		button.addEventListener('click', async () => {
			const done = await navigator.clipboard.writeText(block.querySelector('code').textContent).then(() => true, () => false);
			showToast(done ? t('Đã chép lệnh', 'Command copied') : t('Chưa chép được', 'Could not copy'), done);
		});
		block.prepend(button);
	}
}
