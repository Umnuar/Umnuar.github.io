import { byId } from './theme.js';
import './hero.js';
import { copyEmail } from './palette.js';
import './try.js';
import './bead.js';
import './finale.js';

const copyButton = byId('copy-email');
if (navigator.clipboard) {
	copyButton.hidden = false;
	copyButton.addEventListener('click', copyEmail);
}
