// Ba tấm kính của agent-rules: bấm tấm nào thì tấm đó lên trước, bấm tấm trên cùng thì nó lùi ra sau.
// Cài cho trợ lý nào trong terminal thì tấm của trợ lý đó cũng lên trước.
const sheets = [...document.querySelectorAll('.sheet')]; // từ sau ra trước

function arrange() {
	sheets.forEach((sheet, slot) => {
		sheet.style.setProperty('--slot', slot);
		sheet.style.setProperty('--layer', slot + 1);
		sheet.querySelector('button').setAttribute('aria-pressed', slot === sheets.length - 1);
	});
}
function raise(sheet) {
	sheets.push(...sheets.splice(sheets.indexOf(sheet), 1));
	arrange();
}
for (const sheet of document.querySelectorAll('.sheet')) {
	sheet.addEventListener('click', () => {
		if (sheet !== sheets.at(-1)) return raise(sheet);
		sheets.unshift(sheets.pop());
		arrange();
	});
}
document.addEventListener('agent-installed', ({ detail }) => {
	const sheet = sheets.find((one) => one.dataset.agent === detail);
	if (sheet && sheet !== sheets.at(-1)) raise(sheet);
});
if (sheets.length) arrange();
