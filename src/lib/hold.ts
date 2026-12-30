/** Knopf, der beim Halten weiterzählt: `<button {@attach hold(() => bump(1))}>` */
export const hold = (act: () => void) => (node: HTMLElement) => {
	let delay: ReturnType<typeof setTimeout>;
	let repeat: ReturnType<typeof setInterval>;
	let held = false;
	const release = () => {
		clearTimeout(delay);
		clearInterval(repeat);
	};
	const on: [string, (e: Event) => void][] = [
		['pointerdown', () => {
			release();
			held = false;
			delay = setTimeout(() => {
				held = true;
				repeat = setInterval(act, 70);
			}, 400);
		}],
		['click', () => {
			release();
			if (!held) act();
			held = false;
		}],
		['contextmenu', (e) => e.preventDefault()],
		...['pointerup', 'pointerleave', 'pointercancel'].map((t): [string, () => void] => [t, release])
	];
	for (const [type, fn] of on) node.addEventListener(type, fn);
	return () => {
		release();
		for (const [type, fn] of on) node.removeEventListener(type, fn);
	};
};
