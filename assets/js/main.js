(() => {
	'use strict';

	const THEME_KEY = 'umnuar-theme';
	const TIME_ZONE = 'Asia/Ho_Chi_Minh';
	const root = document.documentElement;
	const byId = (id) => document.getElementById(id);

	// Giao diện: theo hệ thống cho tới khi người xem tự chọn.
	const systemDark = matchMedia('(prefers-color-scheme: dark)');
	const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);
	const syncTheme = () => root.classList.toggle('is-dark', isDark());
	const themeButton = byId('theme-toggle');
	themeButton.hidden = false;
	themeButton.addEventListener('click', () => {
		root.dataset.theme = isDark() ? 'light' : 'dark';
		try {
			localStorage.setItem(THEME_KEY, root.dataset.theme);
		} catch {}
		syncTheme();
	});
	systemDark.addEventListener('change', syncTheme);
	syncTheme();

	// Giờ Việt Nam; mèo ngủ từ 23 giờ tới 6 giờ sáng.
	const cat = byId('cat');
	const clock = byId('clock');
	const timeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
	function updateClock() {
		const time = timeFormat.format(new Date());
		const hour = Number(time.slice(0, 2));
		const asleep = hour >= 23 || hour < 6;
		cat.classList.toggle('asleep', asleep);
		clock.textContent = `Ở Việt Nam đang là ${time}, mèo ${asleep ? 'đang ngủ' : 'còn thức'}.`;
	}
	clock.hidden = false;
	updateClock();
	setInterval(updateClock, 10000);

	// Mắt mèo nhìn theo con trỏ.
	const pupils = cat.querySelector('.pupils');
	if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
		let frame = 0;
		addEventListener(
			'pointermove',
			(event) => {
				if (frame) return;
				frame = requestAnimationFrame(() => {
					frame = 0;
					const box = cat.getBoundingClientRect();
					if (box.bottom < 0) return;
					const dx = event.clientX - (box.left + box.width / 2);
					const dy = event.clientY - (box.top + box.height * 0.58);
					const reach = Math.min(1, Math.hypot(dx, dy) / 300);
					const angle = Math.atan2(dy, dx);
					pupils.style.transform = `translate(${Math.cos(angle) * reach * 13}px, ${Math.sin(angle) * reach * 9}px)`;
				});
			},
			{ passive: true }
		);
	}

	// Chép email.
	const copyButton = byId('copy-email');
	if (navigator.clipboard) {
		const label = copyButton.textContent;
		let timer = 0;
		copyButton.hidden = false;
		copyButton.addEventListener('click', async () => {
			let message = 'Đã chép';
			try {
				await navigator.clipboard.writeText(copyButton.dataset.email);
			} catch {
				message = 'Chưa chép được';
			}
			copyButton.textContent = message;
			byId('live').textContent = message;
			clearTimeout(timer);
			timer = setTimeout(() => {
				copyButton.textContent = label;
				byId('live').textContent = '';
			}, 1800);
		});
	}
})();
