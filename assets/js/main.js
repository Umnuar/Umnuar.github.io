(function () {
	'use strict';

	const BIRTH_TIMESTAMP = new Date('2011-03-30T02:00:00').getTime();
	const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
	const AGE_INTERVAL_MS = 50;
	const CLOCK_INTERVAL_MS = 1000;
	const COPY_FEEDBACK_MS = 1800;
	const THEME_STORAGE_KEY = 'umnuar-theme';

	function readStoredTheme() {
		try {
			return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
		} catch {
			return 'dark';
		}
	}

	function saveStoredTheme(theme) {
		try {
			window.localStorage.setItem(THEME_STORAGE_KEY, theme);
		} catch {
		}
	}

	function initTheme(toggleButton, statusIframe) {
		let currentTheme = readStoredTheme();

		function applyTheme(theme) {
			currentTheme = theme;
			document.documentElement.dataset.theme = theme;

			if (toggleButton) {
				const isLight = theme === 'light';
				toggleButton.setAttribute('aria-pressed', String(isLight));
				const icon = toggleButton.querySelector('i');
				if (icon) {
					icon.className = isLight ? 'nf nf-md-weather_night' : 'nf nf-md-weather_sunny';
				}
			}

			if (statusIframe) {
				statusIframe.src = `https://umnuar.betteruptime.com/badge?theme=${theme}`;
			}
		}

		applyTheme(currentTheme);

		if (toggleButton) {
			toggleButton.addEventListener('click', () => {
				const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
				applyTheme(nextTheme);
				saveStoredTheme(nextTheme);
			});
		}
	}

	function initSpotlight(gridElement, ambientElement) {
		if (!window.matchMedia('(hover: hover)').matches) return;

		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (gridElement) {
			gridElement.addEventListener('pointermove', (event) => {
				const card = event.target.closest('.bento-card');
				if (!card) return;

				const rect = card.getBoundingClientRect();
				card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
				card.style.setProperty('--my', `${event.clientY - rect.top}px`);
			});
		}

		if (ambientElement && !reduceMotion) {
			window.addEventListener('pointermove', (event) => {
				ambientElement.style.setProperty('--px', `${event.clientX}px`);
				ambientElement.style.setProperty('--py', `${event.clientY}px`);
				ambientElement.classList.add('has-pointer');
			});

			document.addEventListener('pointerleave', () => {
				ambientElement.classList.remove('has-pointer');
			});
		}
	}

	function startAgeCounter(wholeElement, fractionElement) {
		if (!wholeElement || !fractionElement) return;

		function update() {
			const formatted = ((Date.now() - BIRTH_TIMESTAMP) / MS_PER_YEAR).toFixed(7);
			const dotIndex = formatted.indexOf('.');
			wholeElement.textContent = formatted.slice(0, dotIndex);
			fractionElement.textContent = formatted.slice(dotIndex);
		}

		update();
		window.setInterval(update, AGE_INTERVAL_MS);
	}

	function getShortTimeZone() {
		try {
			const parts = new Intl.DateTimeFormat('en', { timeZoneName: 'short' }).formatToParts(new Date());
			const tzPart = parts.find((part) => part.type === 'timeZoneName');
			return tzPart ? tzPart.value : '';
		} catch {
			return '';
		}
	}

	function startClock(timeElement, dateElement, tzElement) {
		if (!timeElement || !dateElement) return;

		if (tzElement) {
			tzElement.textContent = getShortTimeZone();
		}

		const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		});
		const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});

		function update() {
			const now = new Date();
			timeElement.textContent = timeFormatter.format(now);
			timeElement.dateTime = now.toISOString();
			dateElement.textContent = dateFormatter.format(now);
		}

		update();
		window.setInterval(update, CLOCK_INTERVAL_MS);
	}

	async function copyText(text) {
		if (navigator.clipboard && window.isSecureContext) {
			try {
				await navigator.clipboard.writeText(text);
				return true;
			} catch {
			}
		}

		const textarea = document.createElement('textarea');
		textarea.value = text;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.opacity = '0';
		document.body.appendChild(textarea);
		textarea.select();

		let copied = false;
		try {
			copied = document.execCommand('copy');
		} finally {
			document.body.removeChild(textarea);
		}
		return copied;
	}

	function initCopyEmail(button, liveRegion) {
		if (!button) return;

		const icon = button.querySelector('i');
		const label = button.querySelector('.copy-label');
		let resetTimer = null;

		function setCopiedState(active) {
			button.classList.toggle('is-copied', active);
			if (icon) {
				icon.className = active ? 'nf nf-md-check' : 'nf nf-md-content_copy';
			}
			if (label) {
				label.textContent = active ? 'Copied' : 'Copy';
			}
			if (liveRegion) {
				liveRegion.textContent = active ? 'Email copied to clipboard' : '';
			}
		}

		button.addEventListener('click', async () => {
			const email = button.dataset.email;
			if (!email) return;

			await copyText(email);
			if (resetTimer) {
				window.clearTimeout(resetTimer);
			}
			setCopiedState(true);
			resetTimer = window.setTimeout(() => {
				setCopiedState(false);
				resetTimer = null;
			}, COPY_FEEDBACK_MS);
		});
	}

	function initReveal() {
		window.requestAnimationFrame(() => {
			window.requestAnimationFrame(() => {
				document.body.classList.add('is-ready');
			});
		});
	}

	function init() {
		initTheme(
			document.getElementById('theme-toggle'),
			document.getElementById('status-iframe')
		);
		initSpotlight(
			document.getElementById('bento-grid'),
			document.getElementById('ambient-bg')
		);
		startAgeCounter(
			document.getElementById('age-whole'),
			document.getElementById('age-fraction')
		);
		startClock(
			document.getElementById('clock-time'),
			document.getElementById('clock-date'),
			document.getElementById('clock-tz')
		);
		initCopyEmail(
			document.getElementById('copy-email'),
			document.getElementById('live-status')
		);
		initReveal();
	}

	init();
})();
