import { visibleWidth } from "@earendil-works/pi-tui";
import type { BuddyAlign } from "./config.ts";
import { LABEL_ROW } from "./state.ts";

/** Spaces between the status label and the face. */
export const LABEL_GAP = 2;

/**
 * One laid-out row, split into segments so the caller can colour the face and
 * the label independently. Concatenating the four fields reproduces the row.
 */
export interface BuddyLine {
	/** Leading padding that pushes the block to the right. */
	indent: string;
	/** Label (or blank filler keeping the face column steady) left of the face. */
	before: string;
	/** The face row itself. */
	face: string;
	/** Label placed right of the face. */
	after: string;
}

export interface LayoutOptions {
	face: readonly string[];
	label: string;
	align: BuddyAlign;
	width: number;
	/** Which face row the label sits beside. Defaults to the eyes row. */
	labelRow?: number;
}

export interface BuddyLayout {
	lines: BuddyLine[];
	/** False when the label was dropped because the terminal is too narrow. */
	labelShown: boolean;
}

/**
 * Lay the buddy out inside a row of `width` columns.
 *
 * The label mirrors to the *inner* side of the face so it always reads inward:
 * left-aligned puts it to the right of the face, right-aligned puts it to the
 * left. When the terminal is too narrow for both, the label is dropped before
 * the face is clipped.
 */
export function layoutBuddy(options: LayoutOptions): BuddyLayout {
	const { face, align, width } = options;
	const labelRow = options.labelRow ?? LABEL_ROW;
	const faceWidth = face.reduce(
		(widest, line) => Math.max(widest, visibleWidth(line)),
		0,
	);

	const rawLabel = options.label.trim();
	const labelWidth = rawLabel.length > 0 ? visibleWidth(rawLabel) : 0;
	const labelCost = labelWidth > 0 ? labelWidth + LABEL_GAP : 0;
	const labelShown = labelCost > 0 && faceWidth + labelCost <= width;
	const label = labelShown ? rawLabel : "";
	const blockWidth = faceWidth + (labelShown ? labelCost : 0);

	const indent =
		align === "right" ? " ".repeat(Math.max(0, width - blockWidth)) : "";

	const lines = face.map((row, index) => {
		const isLabelRow = labelShown && index === labelRow;
		if (align === "left") {
			return {
				indent,
				before: "",
				face: row,
				after: isLabelRow ? `${" ".repeat(LABEL_GAP)}${label}` : "",
			};
		}
		// Right-aligned: the label sits left of the face, and non-label rows get
		// blank filler of the same width so the face stays in one column.
		let before = "";
		if (isLabelRow) before = `${label}${" ".repeat(LABEL_GAP)}`;
		else if (labelShown) before = " ".repeat(labelCost);
		return { indent, before, face: row, after: "" };
	});

	return { lines, labelShown };
}

/** Flatten a laid-out row to a plain, uncoloured string. */
export function plainLine(line: BuddyLine): string {
	return `${line.indent}${line.before}${line.face}${line.after}`;
}

/** Flatten a whole layout to plain strings — handy for tests and snapshots. */
export function plainLines(layout: BuddyLayout): string[] {
	return layout.lines.map(plainLine);
}
