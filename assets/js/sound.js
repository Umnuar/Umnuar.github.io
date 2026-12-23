import { t } from './theme.js';
import { showToast } from './glass.js';

// Giọng đọc lấy thẳng từ hai trang thật. Mỗi lúc chỉ phát một tiếng.
export const SITE = 'https://umnuar.github.io';
const audio = new Audio();
let playing = null;
export function play(url, button) {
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
		showToast(t('Chưa phát được giọng đọc', 'Could not play the audio'), false);
	});
}
