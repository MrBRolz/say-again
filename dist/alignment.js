export function words(text) {
	return (
		text
			.normalize("NFKC")
			.toLocaleLowerCase()
			.match(/[\p{L}\p{N}]+/gu) || []
	).slice(0, 220);
}
export function align(target, transcript) {
	const a = words(target),
		b = words(transcript);
	if (!a.length) throw new Error("Add a practice passage first.");
	const d = Array.from({ length: a.length + 1 }, (_, i) =>
		Array.from({ length: b.length + 1 }, (_, j) =>
			i === 0 ? j : j === 0 ? i : 0,
		),
	);
	for (let i = 1; i <= a.length; i++)
		for (let j = 1; j <= b.length; j++)
			d[i][j] = Math.min(
				d[i - 1][j] + 1,
				d[i][j - 1] + 1,
				d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
			);
	let i = a.length,
		j = b.length;
	const items = [];
	let matched = 0;
	while (i || j) {
		if (
			i &&
			j &&
			d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
		) {
			const same = a[i - 1] === b[j - 1];
			if (same) matched++;
			items.push({
				type: same ? "match" : "replace",
				expected: a[--i],
				heard: b[--j],
			});
		} else if (i && d[i][j] === d[i - 1][j] + 1) {
			items.push({ type: "missing", expected: a[--i], heard: "" });
		} else {
			items.push({ type: "extra", expected: "", heard: b[--j] });
		}
	}
	return {
		score: Math.round(
			100 *
				Math.max(0, 1 - d[a.length][b.length] / Math.max(a.length, b.length)),
		),
		matched,
		expected: a.length,
		heard: b.length,
		items: items.reverse(),
	};
}
