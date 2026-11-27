(function () {
	'use strict';

	const BIRTH_TIMESTAMP = new Date('2011-03-30T02:00:00').getTime();
	const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
	const AGE_INTERVAL_MS = 100;
	const CLOCK_INTERVAL_MS = 1000;
	const COPY_FEEDBACK_MS = 1800;
	const THEME_STORAGE_KEY = 'umnuar-theme';
	const DRAG_THRESHOLD_PX = 6;
	const VIEWPORT_MARGIN_PX = 8;
	const RETURN_FALLBACK_MS = 450;
	const GLOW_HALF_SIZE_PX = 310;
	const DRAG_MEDIA = window.matchMedia('(min-width: 641px)');

	function clamp(value, min, max) {
		return Math.min(Math.max(value, min), max);
	}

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
				toggleButton.setAttribute('aria-pressed', String(theme === 'light'));
			}

			if (statusIframe) {
				const nextSrc = `https://umnuar.betteruptime.com/badge?theme=${theme}`;
				if (statusIframe.getAttribute('src') !== nextSrc) {
					statusIframe.src = nextSrc;
				}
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

	function initSpotlight(gridElement, glowElement) {
		if (!window.matchMedia('(hover: hover)').matches) return;

		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let activeCard = null;
		let activeRect = null;
		let pendingCard = null;
		let cardX = 0;
		let cardY = 0;
		let pendingGlow = false;
		let glowX = 0;
		let glowY = 0;
		let glowVisible = false;
		let rafId = null;

		function invalidateRect() {
			activeCard = null;
			activeRect = null;
		}

		function flush() {
			rafId = null;

			if (gridElement && gridElement.dataset.dragging === '1') {
				pendingCard = null;
				invalidateRect();
				return;
			}

			if (pendingCard) {
				if (pendingCard !== activeCard) {
					activeCard = pendingCard;
					activeRect = pendingCard.getBoundingClientRect();
				}
				if (activeRect) {
					pendingCard.style.setProperty('--mx', `${cardX - activeRect.left}px`);
					pendingCard.style.setProperty('--my', `${cardY - activeRect.top}px`);
				}
				pendingCard = null;
			}

			if (pendingGlow && glowElement) {
				glowElement.style.transform = `translate3d(${glowX - GLOW_HALF_SIZE_PX}px, ${glowY - GLOW_HALF_SIZE_PX}px, 0)`;
				if (!glowVisible) {
					glowVisible = true;
					glowElement.classList.add('has-pointer');
				}
				pendingGlow = false;
			}
		}

		function scheduleFlush() {
			if (!rafId) {
				rafId = window.requestAnimationFrame(flush);
			}
		}

		if (gridElement) {
			gridElement.addEventListener(
				'pointermove',
				(event) => {
					if (gridElement.dataset.dragging === '1') return;
					const card = event.target.closest('.bento-card');
					if (!card) return;

					pendingCard = card;
					cardX = event.clientX;
					cardY = event.clientY;
					scheduleFlush();
				},
				{ passive: true }
			);

			gridElement.addEventListener(
				'pointerleave',
				() => {
					pendingCard = null;
					invalidateRect();
				},
				{ passive: true }
			);

			window.addEventListener('resize', invalidateRect, { passive: true });
			window.addEventListener('scroll', invalidateRect, { passive: true });
		}

		if (glowElement && !reduceMotion) {
			window.addEventListener(
				'pointermove',
				(event) => {
					if (gridElement && gridElement.dataset.dragging === '1') return;
					glowX = event.clientX;
					glowY = event.clientY;
					pendingGlow = true;
					scheduleFlush();
				},
				{ passive: true }
			);

			document.addEventListener(
				'pointerleave',
				() => {
					pendingGlow = false;
					if (glowVisible) {
						glowVisible = false;
						glowElement.classList.remove('has-pointer');
					}
				},
				{ passive: true }
			);
		}
	}

	function initDraggableCards(gridElement, resetButton) {
		if (!gridElement) return;

		const cards = Array.from(gridElement.querySelectorAll('.bento-card'));
		const cardStates = new WeakMap();
		let topZIndex = 10;

		cards.forEach((card) => {
			cardStates.set(card, { dx: 0, dy: 0, moved: false, returnTimer: null });
		});

		function updateResetButton() {
			if (!resetButton) return;
			const anyMoved = cards.some((card) => cardStates.get(card).moved);
			resetButton.hidden = !anyMoved;
		}

		function setOffset(card, dx, dy) {
			card.style.setProperty('--dx', `${dx}px`);
			card.style.setProperty('--dy', `${dy}px`);
		}

		function clearReturning(card, state) {
			if (state.returnTimer) {
				window.clearTimeout(state.returnTimer);
				state.returnTimer = null;
			}
			card.classList.remove('is-returning');
		}

		function resetCard(card, animate) {
			const state = cardStates.get(card);
			clearReturning(card, state);

			if (animate && state.moved) {
				card.classList.add('is-returning');
				state.returnTimer = window.setTimeout(() => clearReturning(card, state), RETURN_FALLBACK_MS);
			}

			state.dx = 0;
			state.dy = 0;
			state.moved = false;
			setOffset(card, 0, 0);
			card.style.zIndex = '';
			updateResetButton();
		}

		function resetAllCards(animate) {
			cards.forEach((card) => resetCard(card, animate));
			topZIndex = 10;
		}

		function clampCardInsideViewport(card) {
			const state = cardStates.get(card);
			if (!state.moved) return;

			const rect = card.getBoundingClientRect();
			const homeLeft = rect.left - state.dx;
			const homeTop = rect.top - state.dy;
			const minDx = VIEWPORT_MARGIN_PX - homeLeft;
			const maxDx = window.innerWidth - VIEWPORT_MARGIN_PX - rect.width - homeLeft;
			const minDy = VIEWPORT_MARGIN_PX - homeTop;
			const maxDy = window.innerHeight - VIEWPORT_MARGIN_PX - rect.height - homeTop;
			const nextDx = minDx <= maxDx ? clamp(state.dx, minDx, maxDx) : state.dx;
			const nextDy = minDy <= maxDy ? clamp(state.dy, minDy, maxDy) : state.dy;

			state.dx = nextDx;
			state.dy = nextDy;
			setOffset(card, nextDx, nextDy);
		}

		cards.forEach((card) => {
			let activePointerId = null;
			let startClientX = 0;
			let startClientY = 0;
			let startDx = 0;
			let startDy = 0;
			let homeLeft = 0;
			let homeTop = 0;
			let cardWidth = 0;
			let cardHeight = 0;
			let didDrag = false;
			let dragRafId = null;

			card.addEventListener('transitionend', (event) => {
				if (event.target !== card || event.propertyName !== 'translate') return;
				clearReturning(card, cardStates.get(card));
			});

			card.addEventListener('pointerdown', (event) => {
				if (!DRAG_MEDIA.matches) return;
				if (event.pointerType === 'mouse' && event.button !== 0) return;
				if (event.target.closest('button, a:not(.bento-card), iframe')) return;

				const state = cardStates.get(card);
				clearReturning(card, state);

				activePointerId = event.pointerId;
				startClientX = event.clientX;
				startClientY = event.clientY;
				startDx = state.dx;
				startDy = state.dy;
				const rect = card.getBoundingClientRect();
				homeLeft = rect.left - state.dx;
				homeTop = rect.top - state.dy;
				cardWidth = rect.width;
				cardHeight = rect.height;
				didDrag = false;

				card.setPointerCapture(event.pointerId);
			});

			card.addEventListener('pointermove', (event) => {
				if (event.pointerId !== activePointerId) return;

				const deltaX = event.clientX - startClientX;
				const deltaY = event.clientY - startClientY;

				if (!didDrag && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;

				if (!didDrag) {
					didDrag = true;
					gridElement.dataset.dragging = '1';
					topZIndex += 1;
					card.style.zIndex = String(topZIndex);
					card.classList.add('is-dragging');
				}

				const minDx = VIEWPORT_MARGIN_PX - homeLeft;
				const maxDx = window.innerWidth - VIEWPORT_MARGIN_PX - cardWidth - homeLeft;
				const minDy = VIEWPORT_MARGIN_PX - homeTop;
				const maxDy = window.innerHeight - VIEWPORT_MARGIN_PX - cardHeight - homeTop;
				const nextDx = minDx <= maxDx ? clamp(startDx + deltaX, minDx, maxDx) : startDx + deltaX;
				const nextDy = minDy <= maxDy ? clamp(startDy + deltaY, minDy, maxDy) : startDy + deltaY;

				const state = cardStates.get(card);
				const wasMoved = state.moved;
				state.dx = nextDx;
				state.dy = nextDy;
				state.moved = true;

				if (!wasMoved) {
					updateResetButton();
				}

				if (!dragRafId) {
					dragRafId = window.requestAnimationFrame(() => {
						dragRafId = null;
						const currentState = cardStates.get(card);
						setOffset(card, currentState.dx, currentState.dy);
					});
				}
			});

			function finishDrag(event) {
				if (event.pointerId !== activePointerId) return;

				if (dragRafId) {
					window.cancelAnimationFrame(dragRafId);
					dragRafId = null;
				}

				if (card.hasPointerCapture(event.pointerId)) {
					card.releasePointerCapture(event.pointerId);
				}

				card.classList.remove('is-dragging');
				delete gridElement.dataset.dragging;
				activePointerId = null;

				if (didDrag) {
					const state = cardStates.get(card);
					setOffset(card, state.dx, state.dy);
					card.dataset.justDragged = '1';
					window.setTimeout(() => {
						delete card.dataset.justDragged;
					}, 0);
				}
			}

			card.addEventListener('pointerup', finishDrag);
			card.addEventListener('pointercancel', finishDrag);

			card.addEventListener('dblclick', (event) => {
				if (!DRAG_MEDIA.matches) return;
				if (event.target.closest('button, a:not(.bento-card)')) return;
				if (cardStates.get(card).moved) {
					resetCard(card, true);
				}
			});
		});

		gridElement.addEventListener(
			'click',
			(event) => {
				const card = event.target.closest('.bento-card');
				if (card && card.dataset.justDragged === '1') {
					event.preventDefault();
					event.stopPropagation();
				}
			},
			true
		);

		if (resetButton) {
			resetButton.addEventListener('click', () => resetAllCards(true));
		}

		DRAG_MEDIA.addEventListener('change', () => {
			if (!DRAG_MEDIA.matches) {
				resetAllCards(false);
			}
		});

		window.addEventListener(
			'resize',
			() => {
				if (!DRAG_MEDIA.matches) return;
				cards.forEach(clampCardInsideViewport);
			},
			{ passive: true }
		);
	}

	function startVisibleInterval(callback, intervalMs) {
		let timerId = null;

		function start() {
			callback();
			if (!timerId) {
				timerId = window.setInterval(callback, intervalMs);
			}
		}

		function stop() {
			if (timerId) {
				window.clearInterval(timerId);
				timerId = null;
			}
		}

		if (document.hidden) {
			callback();
		} else {
			start();
		}

		document.addEventListener('visibilitychange', () => {
			if (document.hidden) {
				stop();
			} else {
				start();
			}
		});
	}

	function startAgeCounter(wholeElement, fractionElement) {
		if (!wholeElement || !fractionElement) return;

		let lastWhole = '';

		function update() {
			const formatted = ((Date.now() - BIRTH_TIMESTAMP) / MS_PER_YEAR).toFixed(7);
			const dotIndex = formatted.indexOf('.');
			const nextWhole = formatted.slice(0, dotIndex);
			if (nextWhole !== lastWhole) {
				lastWhole = nextWhole;
				wholeElement.textContent = nextWhole;
			}
			fractionElement.textContent = formatted.slice(dotIndex);
		}

		startVisibleInterval(update, AGE_INTERVAL_MS);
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

		startVisibleInterval(update, CLOCK_INTERVAL_MS);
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

		const label = button.querySelector('.copy-label');
		let resetTimer = null;

		function setCopiedState(active) {
			button.classList.toggle('is-copied', active);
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

	function init() {
		const grid = document.getElementById('bento-grid');

		initTheme(
			document.getElementById('theme-toggle'),
			document.getElementById('status-iframe')
		);
		initSpotlight(grid, document.getElementById('ambient-glow'));
		initDraggableCards(grid, document.getElementById('reset-layout'));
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
	}

	init();
})();