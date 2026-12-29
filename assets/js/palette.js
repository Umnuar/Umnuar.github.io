import { english, home, onLanguage, onPage, onShow, plain, sweepTheme, t } from './theme.js';
import { showToast } from './glass.js';
import { follow } from './travel.js';
import { nextFeast, nextSeason, toggleSeason } from './season.js';
import { nextHour } from './sky.js';
import { previewCount } from './newyear.js';

const EMAIL = 'umnuar5088.business@gmail.com';
export async function copyEmail() {
	try {
		await navigator.clipboard.writeText(EMAIL);
		showToast(t('Đã chép email', 'Email copied'), true);
	} catch {
		showToast(t('Chưa chép được email', 'Could not copy the email'), false);
	}
}

// Bảng lệnh: Ctrl K (hoặc ⌘ K) rồi gõ vài chữ, có dấu hay không đều được.
const go = (path) => () => follow(new URL(path, home));
// Trang đang mở. Trang 404 đứng riêng, không có .page.
const here = () => document.querySelector('.page:not(.away, .leaving)') ?? document;
// Trang trí theo mùa chỉ có ở những trang có phần đầu trang lớn.
let seasonal = null;
const changeSeason = () => showToast(t('Đang xem ', 'Now showing ') + nextSeason(), true);
const changeFeast = () => showToast(t('Đang xem ', 'Now showing ') + nextFeast(), true);
const changeHour = () => showToast(t('Đang xem ', 'Now showing ') + nextHour(), true);
const switchSeason = () => showToast(toggleSeason() ? t('Đã bật trang trí theo mùa', 'Seasonal decorations are on') : t('Đã tắt trang trí theo mùa', 'Seasonal decorations are off'), true);
const switchLanguage = () => here().querySelector('.tools [hreflang]').click();
const commands = () => (english
	? [
			['Back to top', 'Home', go('./#top'), 'umnuar'],
			['See the projects', 'Home', go('./#projects'), 'work'],
			['Contact', 'Home', go('./#contact'), 'mail hire price'],
			['Setup', 'Guide', go('setup/'), 'install how to about guide docs'],
			['Open the Xơ Đăng Dictionary', 'App', go('/xodang/'), 'sedang xodang translate'],
			['Open Học Mây', 'App', go('/hoc-may/'), 'english listening dictation'],
			['Open Real Exam', 'App', go('/Real-Exam/'), 'test exam pdf word quiz'],
			['How the Xơ Đăng Dictionary was made', 'Story', go('projects/xo-dang-dictionary/'), 'sedang xodang'],
			['How Học Mây was made', 'Story', go('projects/hoc-may/'), 'english listening'],
			['How Real Exam was made', 'Story', go('projects/real-exam/'), 'test exam pdf word'],
			['How agent-rules was made', 'Story', go('projects/agent-rules/'), 'ai claude codex gemini'],
			['Switch light and dark', 'Action', sweepTheme, 'theme mode black white'],
			['Change season', 'Action', seasonal && changeSeason, 'spring summer autumn winter snow rain leaves flowers'],
			['New Year countdown', 'Action', seasonal && previewCount, 'fireworks happy ten seconds'],
			['Preview the holidays', 'Action', seasonal && changeFeast, 'christmas noel new year fireworks tet lunar mid-autumn feast decorations season'],
			['Change time of day', 'Action', seasonal && changeHour, 'light sun moon night morning'],
			['Seasonal decorations on or off', 'Action', seasonal && switchSeason, 'stop hide'],
			['Tiếng Việt', 'Action', switchLanguage, 'vietnamese language'],
			['Copy email', 'Action', copyEmail, 'mail contact'],
			['Message me on Messenger', 'Link', go('https://m.me/Umnuar'), 'hire price cost contact chat facebook'],
			['GitHub', 'Link', go('https://github.com/Umnuar'), 'source code'],
			['Facebook', 'Link', go('https://facebook.com/Umnuar'), ''],
			['Discord', 'Link', go('https://discord.gg/h33GtuwkZ9'), ''],
			['Service status', 'Link', go('https://umnuar.betteruptime.com'), 'uptime']
		]
	: [
			['Về đầu trang', 'Trang chủ', go('./#top'), 'umnuar home'],
			['Xem các dự án', 'Trang chủ', go('./#du-an'), 'project'],
			['Liên hệ', 'Trang chủ', go('./#lien-he'), 'contact thue bang gia'],
			['Cài đặt', 'Hướng dẫn', go('cai-dat/'), 'introduction install cai dat huong dan setup'],
			['Mở Từ Điển Xơ Đăng', 'Ứng dụng', go('/xodang/'), 'xodang dich tra tu'],
			['Vào Học Mây', 'Ứng dụng', go('/hoc-may/'), 'tieng anh nghe dictation'],
			['Mở Real Exam', 'Ứng dụng', go('/Real-Exam/'), 'lam de thi trac nghiem pdf word'],
			['Chuyện làm Từ Điển Xơ Đăng', 'Bài viết', go('du-an/tu-dien-xo-dang/'), 'xodang'],
			['Chuyện làm Học Mây', 'Bài viết', go('du-an/hoc-may/'), 'tieng anh'],
			['Chuyện làm Real Exam', 'Bài viết', go('du-an/real-exam/'), 'de thi trac nghiem pdf word'],
			['Chuyện làm agent-rules', 'Bài viết', go('du-an/agent-rules/'), 'ai quy tac claude codex gemini'],
			['Đổi sáng tối', 'Thao tác', sweepTheme, 'giao dien theme dark light nen den trang'],
			['Chép email', 'Thao tác', copyEmail, 'mail lien he'],
			['Đổi mùa', 'Thao tác', seasonal && changeSeason, 'xuan ha thu dong tuyet mua la hoa trang tri'],
			['Đếm ngược năm mới', 'Thao tác', seasonal && previewCount, 'giao thua phao hoa dem nguoc 10 giay'],
			['Xem các ngày lễ', 'Thao tác', seasonal && changeFeast, 'giang sinh noel nam moi phao hoa tet trung thu gio to quoc khanh vu lan thieu nhi phu nu nha giao trang tri mua'],
			['Đổi giờ trong ngày', 'Thao tác', seasonal && changeHour, 'sang trua chieu toi dem trang mat troi anh sang'],
			['Bật tắt trang trí mùa', 'Thao tác', seasonal && switchSeason, 'an hien'],
			['English', 'Thao tác', switchLanguage, 'tieng anh ngon ngu language'],
			['Nhắn Messenger', 'Liên kết', go('https://m.me/Umnuar'), 'thue gia bao nhieu lien he chat facebook'],
			['GitHub', 'Liên kết', go('https://github.com/Umnuar'), 'ma nguon code'],
			['Facebook', 'Liên kết', go('https://facebook.com/Umnuar'), ''],
			['Discord', 'Liên kết', go('https://discord.gg/h33GtuwkZ9'), ''],
			['Trạng thái dịch vụ', 'Liên kết', go('https://umnuar.betteruptime.com'), 'uptime status']
		]
).filter(([, , action]) => action).map(([label, group, run, more]) => ({ label, group, run, words: plain(`${label} ${group} ${more}`) }));

const dialog = document.createElement('dialog');
dialog.className = 'palette';
dialog.setAttribute('aria-label', t('Tìm nhanh', 'Search'));
dialog.innerHTML = `<input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" aria-label="${t('Tìm nhanh', 'Search')}" placeholder="${t('Gõ để tìm', 'Type to search')}" autocomplete="off" spellcheck="false" enterkeyhint="go" />
	<ul id="palette-list" role="listbox" aria-label="${t('Kết quả', 'Results')}"></ul>
	<p class="none" hidden>${t('Không có mục nào khớp. Thử “dự án” hoặc “email”.', 'Nothing matches. Try “projects” or “email”.')}</p>`;
document.body.append(dialog);
const input = dialog.querySelector('input');
const list = dialog.querySelector('ul');
let options = [];
let picked = 0;

let COMMANDS = [];
function fill() {
	seasonal = here().querySelector('.hero');
	list.replaceChildren();
	COMMANDS = commands();
	COMMANDS.forEach((command, index) => {
		const item = document.createElement('li');
		item.id = `palette-${index}`;
		item.setAttribute('role', 'option');
		const group = document.createElement('span');
		group.textContent = command.group;
		item.append(command.label, group);
		item.addEventListener('click', () => run(command));
		item.addEventListener('pointermove', () => pick(options.indexOf(command)));
		list.append(item);
		command.item = item;
	});
}
fill();
onLanguage(fill);
onShow(fill);

function pick(index) {
	if (!options.length) return input.removeAttribute('aria-activedescendant');
	picked = (index + options.length) % options.length;
	for (const { item } of COMMANDS) item.setAttribute('aria-selected', String(item === options[picked].item));
	input.setAttribute('aria-activedescendant', options[picked].item.id);
}
function filter() {
	const parts = plain(input.value).split(/\s+/).filter(Boolean);
	options = COMMANDS.filter(({ words }) => parts.every((part) => words.includes(part)));
	for (const command of COMMANDS) command.item.hidden = !options.includes(command);
	dialog.querySelector('.none').hidden = options.length > 0;
	pick(0);
	list.scrollTop = 0;
}
function run(command) {
	dialog.close();
	command.run();
}
export function openPalette() {
	if (dialog.open) return dialog.close();
	input.value = '';
	filter();
	dialog.showModal();
	input.focus();
}
input.addEventListener('input', filter);
input.addEventListener('keydown', (event) => {
	// Đang gõ dấu dở bằng bộ gõ thì để yên.
	if (event.isComposing) return;
	const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
	if (move) pick(picked + move);
	else if (event.key === 'Enter' && options.length) run(options[picked]);
	else return;
	event.preventDefault();
	options[picked]?.item.scrollIntoView({ block: 'nearest' });
});
dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
addEventListener('keydown', (event) => {
	if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
	event.preventDefault();
	openPalette();
});
onPage((page) => {
	const opener = page.querySelector('.quick');
	if (/Mac|iPhone|iPad/.test(navigator.platform)) opener.querySelector('kbd').textContent = '⌘ K';
	opener.hidden = false;
	opener.addEventListener('click', openPalette);
});
