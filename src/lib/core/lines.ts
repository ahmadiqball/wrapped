/**
 * A capture draws a copy of the card in which every text box is locked to the exact width it
 * had on the page. Phones and browsers can draw the same words a hair wider in that copy,
 * and then a title that fitted on one line breaks onto a second and lands on what is below
 * it. So before capturing, the line breaks on the page are written into the text itself.
 *
 * Only for cards mounted offscreen for a capture: it edits their text.
 */
export function lockLines(root: HTMLElement) {
	// Read everything first, then write, so one change can't move the next measurement.
	const writes: (() => void)[] = [];
	for (const el of root.querySelectorAll<HTMLElement>('*')) {
		const style = getComputedStyle(el);
		if (style.display === 'inline' || style.whiteSpace !== 'normal') continue;
		if (!el.textContent?.trim() || !hasOnlyInline(el)) continue;

		const lines = linesOf(el);
		if (!lines) continue;
		if (lines.length === 1) {
			writes.push(() => (el.style.whiteSpace = 'nowrap'));
		} else if (el.childNodes.length === 1 && el.firstChild instanceof Text) {
			const text = el.firstChild;
			writes.push(() => {
				text.data = lines.join('\n');
				el.style.whiteSpace = 'pre';
			});
		}
	}
	for (const write of writes) write();
}

const hasOnlyInline = (el: HTMLElement) =>
	[...el.querySelectorAll('*')].every(
		(child) => child.tagName !== 'BR' && getComputedStyle(child).display === 'inline'
	);

/** The text as the page broke it into lines, or null if a break falls inside a word. */
function linesOf(el: HTMLElement): string[] | null {
	const lines: string[] = [];
	const range = document.createRange();
	const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	let middle = Infinity;
	while (walker.nextNode()) {
		const text = walker.currentNode as Text;
		for (const word of text.data.matchAll(/\S+/g)) {
			range.setStart(text, word.index);
			range.setEnd(text, word.index + word[0].length);
			const rects = range.getClientRects();
			if (rects.length !== 1) return null;
			// On one line a word starts after the one before it. Starting before that word's middle
			// means a new line, for centred text and on tilted cards too.
			if (rects[0].left < middle) lines.push(word[0]);
			else lines[lines.length - 1] += ` ${word[0]}`;
			middle = rects[0].left + rects[0].width / 2;
		}
	}
	return lines.length ? lines : null;
}
