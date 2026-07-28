import assert from "node:assert/strict";
import { test } from "node:test";
import { visibleWidth } from "@earendil-works/pi-tui";
import { LABEL_GAP, layoutBuddy, plainLines } from "../src/layout.ts";
import { faceLines } from "../src/state.ts";

const FACE = faceLines("• •");
const FACE_WIDTH = 8; // " ╭─ π ─╮"

function render(align: "left" | "right", width: number, label = "thinking") {
	return plainLines(layoutBuddy({ face: FACE, label, align, width }));
}

test("the face is the width we assume in these tests", () => {
	for (const row of FACE) assert.equal(visibleWidth(row), FACE_WIDTH);
});

test("left-aligned puts the label to the right of the face", () => {
	assert.deepEqual(render("left", 40), [
		" ╭─ π ─╮",
		" │ • • │  thinking",
		" ╰─┬─┬─╯",
	]);
});

test("right-aligned mirrors the label to the left of the face", () => {
	assert.deepEqual(render("right", 40), [
		`${" ".repeat(32)} ╭─ π ─╮`,
		`${" ".repeat(22)}thinking   │ • • │`,
		`${" ".repeat(32)} ╰─┬─┬─╯`,
	]);
});

test("right-aligned ends flush with the terminal edge at any width", () => {
	for (const width of [30, 40, 61, 80, 120]) {
		for (const line of render("right", width)) {
			assert.equal(visibleWidth(line), width, `width ${width}`);
		}
	}
});

test("left-aligned never pads on the left", () => {
	for (const width of [30, 40, 80]) {
		for (const line of render("left", width)) {
			assert.ok(!line.startsWith("  "), `width ${width}: "${line}"`);
		}
	}
});

test("the face column is identical on all three rows", () => {
	for (const align of ["left", "right"] as const) {
		for (const width of [24, 40, 100]) {
			const columns = layoutBuddy({
				face: FACE,
				label: "running command",
				align,
				width,
			}).lines.map(
				(line) => visibleWidth(line.indent) + visibleWidth(line.before),
			);
			assert.equal(new Set(columns).size, 1, `${align} @ ${width}: ${columns}`);
		}
	}
});

test("the label is dropped, not the face, when the terminal is too narrow", () => {
	const width = FACE_WIDTH + LABEL_GAP + 3; // room for the face but not the label
	const layout = layoutBuddy({
		face: FACE,
		label: "thinking",
		align: "right",
		width,
	});
	assert.equal(layout.labelShown, false);
	const lines = plainLines(layout);
	lines.forEach((line, index) => {
		assert.ok(
			line.endsWith(FACE[index] ?? ""),
			`face row ${index} intact: "${line}"`,
		);
		assert.ok(visibleWidth(line) <= width, `"${line}" fits in ${width}`);
	});
});

test("the label survives at exactly the width it needs", () => {
	const width = FACE_WIDTH + LABEL_GAP + visibleWidth("thinking");
	const layout = layoutBuddy({
		face: FACE,
		label: "thinking",
		align: "right",
		width,
	});
	assert.equal(layout.labelShown, true);
	assert.equal(visibleWidth(plainLines(layout)[1] ?? ""), width);
});

test("an empty label is simply omitted", () => {
	const layout = layoutBuddy({
		face: FACE,
		label: "   ",
		align: "left",
		width: 40,
	});
	assert.equal(layout.labelShown, false);
	assert.deepEqual(plainLines(layout), [...FACE]);
});

test("a zero width does not throw or produce negative padding", () => {
	for (const align of ["left", "right"] as const) {
		const lines = render(align, 0);
		assert.equal(lines.length, 3);
		for (const line of lines) assert.ok(!line.includes("NaN"), line);
	}
});
