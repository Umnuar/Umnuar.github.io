// Sóng kính lan từ nút ra hết màn hình: đổi sáng tối (theme.js) và đổi tiếng Việt, tiếng Anh dùng chung.
// Đổi tiếng là sang trang khác: trang cũ ghi lại chỗ bấm và chỗ đang đọc, trang mới mở sóng từ đó.
// Tệp này phải chạy trước khi trang vẽ lần đầu, nên nó là script thường trong <head>.
(() => {
	const KEY = 'umnuar-sweep';
	const root = document.documentElement;
	const still = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more)');
	let ring = null;
	let latest = null;
	// real: máy có card đồ họa thật (lens.js kiểm tra). Không có thì bỏ phần làm mờ và phóng cho nhẹ.
	const sweep = (globalThis.sweep = { real: false, prepare, play });

	function prepare({ x, y, real }) {
		if (!ring) {
			ring = document.createElement('div');
			ring.className = 'sweep';
			ring.setAttribute('aria-hidden', 'true');
			document.body.append(ring);
		}
		root.style.setProperty('--sweep-x', `${x}px`);
		root.style.setProperty('--sweep-y', `${y}px`);
		root.classList.add('sweeping');
		root.classList.toggle('frosted', real);
	}
	const clean = () => root.classList.remove('sweeping', 'frosted');

	// warm: việc cần xong trước khi sóng chạy. Trong lúc đó trang cũ vẫn đứng yên trên màn hình.
	function play(turn, { x, y, real }, warm) {
		const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
		const parts = [];
		latest = turn;
		turn.ready
			.then(async () => {
				const add = (part, frames, options) => {
					const one = root.animate(frames, { duration: 1100, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both', pseudoElement: `::view-transition-${part}`, ...options });
					if (warm) one.pause();
					parts.push(one);
				};
				// Mép trang mới và vòng kính cùng đi theo --sweep nên không bao giờ lệch nhau.
				const spread = { '--sweep': ['0px', `${reach}px`] };
				add('new(root)', spread);
				add('group(sweep)', spread);
				add('new(root)', { scale: real ? [1.05, 1] : [1, 1] });
				// Trang cũ bị sóng đẩy nhẹ ra ngoài.
				add('old(root)', { scale: real ? [1, 1.03] : [1, 1] });
				add('group(sweep)', { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.8, 1] }, { easing: 'linear' });
				if (!warm) return;
				await warm();
				for (const one of parts) one.play();
			})
			.catch(() => {});
		turn.finished
			.catch(() => {})
			.finally(() => {
				// fill: both giữ hiệu ứng lại mãi, không dọn thì lần đổi sau bị chồng lên.
				for (const part of parts) part.cancel();
				if (latest === turn) clean();
			});
	}

	const link = () => document.querySelector('.tools [hreflang]');
	const parts = () => [...document.querySelectorAll('.hero, .opening, .project, .part, footer')];

	// Đang đọc phần nào thì trang kia mở đúng phần đó.
	function place() {
		if (scrollY < 40) return null;
		const boxes = parts().map((part) => part.getBoundingClientRect());
		const at = boxes.findLastIndex((box) => box.top <= innerHeight * 0.4);
		return at < 0 ? null : { at, count: boxes.length, share: (innerHeight * 0.4 - boxes[at].top) / boxes[at].height };
	}
	function restore({ at, count, share }) {
		const all = parts();
		if (all.length !== count) return;
		const box = all[at].getBoundingClientRect();
		scrollTo({ top: scrollY + box.top + share * box.height - innerHeight * 0.4, behavior: 'instant' });
	}

	addEventListener('pageswap', (event) => {
		const to = event.activation?.entry?.url;
		const way = link();
		if (!event.viewTransition || !to || !way || still.matches) return;
		const next = new URL(to);
		if (next.origin !== location.origin || next.pathname !== new URL(way.href).pathname) return;
		const box = way.getBoundingClientRect();
		const seen = box.bottom > 0 && box.top < innerHeight;
		const note = {
			x: seen ? box.left + box.width / 2 : innerWidth / 2,
			y: seen ? box.top + box.height / 2 : innerHeight / 2,
			real: sweep.real,
			solid: Boolean(document.querySelector('.hero.solid')),
			place: event.activation.navigationType === 'traverse' || next.hash ? null : place()
		};
		try {
			sessionStorage.setItem(KEY, JSON.stringify(note));
		} catch {
			return;
		}
		prepare(note);
	});

	// Chờ khối tên 3D dựng xong để nó không nhảy ra giữa lúc sóng đang lan.
	const parsed = () => performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd > 0;
	const settled = (note) => async () => {
		const until = performance.now() + 900;
		// Script còn chèn thêm nội dung làm trang dài ra, nên chờ chạy xong rồi mới canh lại chỗ đang đọc.
		while (!parsed() && performance.now() < until) await new Promise((next) => setTimeout(next, 30));
		if (note.place) restore(note.place);
		while (note.solid && scrollY < innerHeight / 2 && !document.querySelector('.hero.solid') && performance.now() < until) await new Promise((next) => setTimeout(next, 30));
		await new Promise((next) => setTimeout(next, 60));
		for (const one of document.getAnimations()) if (!one.effect.pseudoElement && one.effect.target?.closest('.hero') && one.effect.getComputedTiming().endTime !== Infinity) one.finish();
	};

	addEventListener('pagereveal', (event) => {
		// Quay lại bằng nút Back thì trang cũ còn nguyên dấu của lần đi.
		clean();
		let note = null;
		try {
			note = JSON.parse(sessionStorage.getItem(KEY));
			sessionStorage.removeItem(KEY);
		} catch {}
		if (!note) return;
		if (note.place) restore(note.place);
		if (!event.viewTransition) return;
		prepare(note);
		play(event.viewTransition, note, settled(note));
	});
})();
