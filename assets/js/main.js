import { byId } from './theme.js';
import './language.js';
import './travel.js';
import './hero.js';
import { copyEmail } from './palette.js';
import './try.js';
import './bead.js';
import './finale.js';
import './trims.js';
import './sheets.js';
import './terminal.js';
import './guide.js';
import './tab.js';

const copyButton = byId('copy-email');
if (navigator.clipboard) {
	copyButton.hidden = false;
	copyButton.addEventListener('click', copyEmail);
}
