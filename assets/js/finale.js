import { createLens } from './lens.js';
import { decorate } from './season.js';

// Cuối trang: thấu kính trở lại, lướt qua dòng email rồi nằm đợi.
const host = document.querySelector('.finale');
decorate(host.closest('footer'), { share: 0.6 });
new IntersectionObserver(([entry], observer) => {
	if (!entry.isIntersecting) return;
	observer.disconnect();
	const element = document.createElement('div');
	element.className = 'lens waiting'; // ẩn cho tới lúc lướt vào
	element.setAttribute('aria-hidden', 'true');
	element.append(document.createElement('canvas'));
	host.append(element);
	const lens = createLens(host, { text: 'h2, .offer, .email a', anchor: '.email', at: matchMedia('(max-width: 760px)').matches ? [0.86, 1.16] : [0.74, 0.27] });
	host.addEventListener('pointerleave', lens.goHome);
	new IntersectionObserver(([seen], watcher) => {
		if (!seen.isIntersecting) return;
		watcher.disconnect();
		element.classList.remove('waiting');
		lens.enter();
	}, { threshold: 0.4 }).observe(host);
}, { rootMargin: '900px' }).observe(host);
