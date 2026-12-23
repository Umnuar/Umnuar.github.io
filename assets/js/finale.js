import { createLens } from './lens.js';

// Cuối trang: thấu kính trở lại, lướt qua dòng email rồi nằm đợi.
const host = document.querySelector('.finale');
new IntersectionObserver(([entry], observer) => {
	if (!entry.isIntersecting) return;
	observer.disconnect();
	const element = document.createElement('div');
	element.className = 'lens';
	element.setAttribute('aria-hidden', 'true');
	element.append(document.createElement('canvas'));
	host.append(element);
	const lens = createLens(host, { text: 'h2, .email a', anchor: '.email', at: [0.74, 0.27] });
	host.addEventListener('pointerleave', lens.goHome);
	new IntersectionObserver(([seen], watcher) => {
		if (!seen.isIntersecting) return;
		watcher.disconnect();
		lens.enter();
	}, { threshold: 0.7 }).observe(host);
}, { rootMargin: '900px' }).observe(host);
