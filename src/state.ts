export type BuddyState =
	| "idle"
	| "thinking"
	| "reading"
	| "searching"
	| "writing"
	| "running"
	| "working"
	| "done"
	| "error";

export type ColorToken =
	| "accent"
	| "border"
	| "borderAccent"
	| "success"
	| "error"
	| "warning"
	| "muted";

export interface StateStyle {
	label: string;
	color: ColorToken;
	eyes: string[];
}

export const STATE_STYLE: Record<BuddyState, StateStyle> = {
	idle: { label: "ready", color: "muted", eyes: ["• •"] },
	thinking: {
		label: "thinking",
		color: "accent",
		eyes: ["· ·", "• ·", "· •", "• •"],
	},
	reading: {
		label: "reading",
		color: "border",
		eyes: ["◉ ◉", "◉ •", "◉ ◉", "• ◉"],
	},
	searching: {
		label: "searching",
		color: "borderAccent",
		eyes: ["⌕ ⌕", "• ⌕", "⌕ •", "◉ ◉"],
	},
	writing: {
		label: "writing",
		color: "success",
		eyes: ["▰ ▰", "• •", "▰ ▰", "• •"],
	},
	running: {
		label: "running command",
		color: "warning",
		eyes: ["> _", "_ <", "> _", "• •"],
	},
	working: {
		label: "working",
		color: "accent",
		eyes: ["• •", "· •", "• ·", "• •"],
	},
	done: { label: "done!", color: "success", eyes: ["^ ^"] },
	error: { label: "uh-oh", color: "error", eyes: ["× ×"] },
};

/** States that hold still instead of animating. */
export const STATIC_STATES: readonly BuddyState[] = ["idle", "done", "error"];

export function isStaticState(state: BuddyState): boolean {
	return STATIC_STATES.includes(state);
}

/** Map a tool name to the buddy state it should show while running. */
export function stateForTool(toolName: string): BuddyState {
	// Separators become spaces so word boundaries work on snake_case and
	// dotted tool names: `read_symbol` and `lens.read` both count as reads.
	const name = toolName.toLowerCase().replace(/[^a-z0-9]+/g, " ");
	if (/write|edit|replace|patch/.test(name)) return "writing";
	if (/\bread\b/.test(name)) return "reading";
	if (/grep|find|search|glob|lens|navigation/.test(name)) return "searching";
	if (/bash|shell|exec|command/.test(name)) return "running";
	return "working";
}

/** The three face rows, given the current eye frame. */
export function faceLines(eyes: string): [string, string, string] {
	return [" ╭─ π ─╮", ` │ ${eyes} │`, " ╰─┬─┬─╯"];
}

/** Index of the face row the status label sits beside. */
export const LABEL_ROW = 1;
