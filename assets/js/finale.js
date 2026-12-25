import { createLens } from './lens.js';
import { decorate } from './season.js';
import { onLanguage } from './theme.js';

// Cuối trang: thấu kính trở lại, lướt vào rồi nằm đợi cạnh tiêu đề, trên điện thoại thì cạnh nút nhắn tin.
const host = document.querySelector('.finale');
let lens = null;
const pictures = decorate(host.closest('footer'), { share: 0.6, heavens: false, branched: () => lens?.reread() });
onLanguage(() => lens?.reread());
// Cành cây nằm trong footer, còn kính tính từ khung của phần liên hệ.
const picture = () => pictures().map((one) => ({ ...one, x: one.x - host.offsetLeft, y: one.y - host.offsetTop }));
new IntersectionObserver(([entry], observer) => {
	if (!entry.isIntersecting) return;
	observer.disconnect();
	const element = document.createElement('div');
	element.className = 'lens waiting'; // ẩn cho tới lúc lướt vào
	element.setAttribute('aria-hidden', 'true');
	element.append(document.createElement('canvas'));
	host.append(element);
	const phone = matchMedia('(max-width: 760px)').matches;
	lens = createLens(host, { picture, text: 'h2, .offer, .prices b, .prices span, .email a', anchor: phone ? '.actions' : 'h2', at: phone ? [0.84, 0.5] : [0.52, 0.5] });
	host.addEventListener('pointerleave', lens.goHome);
	new IntersectionObserver(([seen], watcher) => {
		if (!seen.isIntersecting) return;
		watcher.disconnect();
		element.classList.remove('waiting');
		lens.enter();
	}, { threshold: 0.4 }).observe(host);
}, { rootMargin: '900px' }).observe(host);
