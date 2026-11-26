(function () {
	'use strict';

	const BIRTH_TIMESTAMP = new Date('2011-03-30T02:00:00').getTime();
	const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
	const AGE_INTERVAL_MS = 50;
	const CLOCK_INTERVAL_MS = 1000;
	const COPY_FEEDBACK_MS = 1800;
	const SNAP_FALLBACK_MS = 400;
	const DESKTOP_MEDIA = window.matchMedia('(min-width: 737px)');

	function clamp(value, min, max) {
		return Math.min(Math.max(value, min), max);
	}

	function initDraggableWindow(stageElement, handleElement, resetButton) {
		if (!stageElement) return;

		const dragTarget = handleElement || stageElement;
		let hasMoved = false;
		let activePointerId = null;
		let grabOffsetX = 0;
		let grabOffsetY = 0;
		let snapTimer = null;

		function setResetVisibility(visible) {
			if (!resetButton) return;
			resetButton.hidden = !visible;
		}

		function clearSnap() {
			if (snapTimer) {
				window.clearTimeout(snapTimer);
				snapTimer = null;
			}
			stageElement.classList.remove('is-snapping');
		}

		function setPosition(x, y) {
			const maxX = Math.max(0, window.innerWidth - stageElement.offsetWidth);
			const maxY = Math.max(0, window.innerHeight - stageElement.offsetHeight);

			stageElement.style.left = `${clamp(x, 0, maxX)}px`;
			stageElement.style.top = `${clamp(y, 0, maxY)}px`;
		}

		function centerStage(animate) {
			if (!DESKTOP_MEDIA.matches) {
				clearSnap();
				stageElement.style.left = '';
				stageElement.style.top = '';
				stageElement.classList.remove('is-dragging');
				hasMoved = false;
				setResetVisibility(false);
				return;
			}

			clearSnap();
			if (animate) {
				stageElement.classList.add('is-snapping');
				snapTimer = window.setTimeout(clearSnap, SNAP_FALLBACK_MS);
			}

			const x = (window.innerWidth - stageElement.offsetWidth) / 2;
			const y = (window.innerHeight - stageElement.offsetHeight) / 2;
			setPosition(x, y);
			hasMoved = false;
			setResetVisibility(false);
		}

		function handleResize() {
			if (!DESKTOP_MEDIA.matches) {
				centerStage(false);
				return;
			}

			if (hasMoved) {
				setPosition(stageElement.offsetLeft, stageElement.offsetTop);
			} else {
				centerStage(false);
			}
		}

		function releasePointer(event) {
			if (event.pointerId !== activePointerId) return;

			if (dragTarget.hasPointerCapture(event.pointerId)) {
				dragTarget.releasePointerCapture(event.pointerId);
			}
			activePointerId = null;
			stageElement.classList.remove('is-dragging');
		}

		stageElement.addEventListener('transitionend', (event) => {
			if (event.target !== stageElement) return;
			if (event.propertyName === 'left' || event.propertyName === 'top') {
				clearSnap();
			}
		});

		dragTarget.addEventListener('pointerdown', (event) => {
			if (!DESKTOP_MEDIA.matches) return;
			if (event.target.closest('button')) return;
			if (event.pointerType === 'mouse' && event.button !== 0) return;

			clearSnap();
			activePointerId = event.pointerId;
			const rect = stageElement.getBoundingClientRect();
			grabOffsetX = event.clientX - rect.left;
			grabOffsetY = event.clientY - rect.top;
			stageElement.classList.add('is-dragging');
			dragTarget.setPointerCapture(event.pointerId);
		});

		dragTarget.addEventListener('pointermove', (event) => {
			if (event.pointerId !== activePointerId) return;

			hasMoved = true;
			setResetVisibility(true);
			setPosition(event.clientX - grabOffsetX, event.clientY - grabOffsetY);
		});

		dragTarget.addEventListener('pointerup', releasePointer);
		dragTarget.addEventListener('pointercancel', releasePointer);

		dragTarget.addEventListener('dblclick', (event) => {
			if (!DESKTOP_MEDIA.matches) return;
			if (event.target.closest('button')) return;
			centerStage(true);
		});

		if (resetButton) {
			resetButton.addEventListener('click', () => centerStage(true));
		}

		centerStage(false);
		window.addEventListener(
			'load',
			() => {
				if (!hasMoved && DESKTOP_MEDIA.matches) centerStage(false);
			},
			{ once: true }
		);
		window.addEventListener('resize', handleResize);
		DESKTOP_MEDIA.addEventListener('change', () => centerStage(false));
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

	function startAgeCounter(element) {
		if (!element) return;

		function update() {
			const age = (Date.now() - BIRTH_TIMESTAMP) / MS_PER_YEAR;
			element.textContent = age.toFixed(7);
		}

		update();
		window.setInterval(update, AGE_INTERVAL_MS);
	}

	function startClock(element) {
		if (!element) return;

		const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
		const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		});

		function update() {
			const now = new Date();
			element.textContent = `${dateFormatter.format(now)} ${timeFormatter.format(now)}`;
			element.dateTime = now.toISOString();
		}

		update();
		window.setInterval(update, CLOCK_INTERVAL_MS);
	}

	function initIntro() {
		function play() {
			if (document.body.classList.contains('is-playing')) return;
			document.body.classList.remove('is-loading');
			document.body.classList.add('is-playing');
		}

		window.requestAnimationFrame(() => {
			window.requestAnimationFrame(play);
		});
	}

	function init() {
		initDraggableWindow(
			document.getElementById('window-stage'),
			document.getElementById('window-drag-handle'),
			document.getElementById('reset-position')
		);
		initCopyEmail(
			document.getElementById('copy-email'),
			document.getElementById('live-status')
		);
		startAgeCounter(document.getElementById('dynamic-age'));
		startClock(document.getElementById('current-date-time'));
		initIntro();
	}

	init();
})();
