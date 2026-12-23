import { byId } from './theme.js';
import './lens.js';
import { copyEmail } from './palette.js';
import './try.js';
import './bead.js';

const copyButton = byId('copy-email');
if (navigator.clipboard) {
	copyButton.hidden = false;
	copyButton.addEventListener('click', copyEmail);
}
