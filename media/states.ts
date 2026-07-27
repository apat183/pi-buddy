/**
 * Dev-only demo harness (not shipped in the npm tarball).
 *
 * Renders the real BuddyWidget through each state so the demo GIF can show the
 * animation without making any model calls. Run it with:
 *
 *   node media/states.ts
 */
import { Theme } from "@earendil-works/pi-coding-agent";
import type { TUI } from "@earendil-works/pi-tui";
import { BuddyWidget } from "../src/buddy-widget.ts";
import type { BuddyAlign } from "../src/config.ts";
import type { BuddyState } from "../src/state.ts";

const FRAME_MS = 180;

/**
 * Only the tokens BuddyWidget can ask for, so the demo does not depend on the
 * developer's configured theme. Nord-ish palette.
 */
const PALETTE = {
	accent: "#88c0d0",
	border: "#81a1c1",
	borderAccent: "#b48ead",
	borderMuted: "#4c566a",
	success: "#a3be8c",
	error: "#bf616a",
	warning: "#ebcb8b",
	muted: "#7b88a1",
	dim: "#616e88",
	text: "#eceff4",
	// The Theme constructor always derives thinkingMax from this one, so it has
	// to be present even though the buddy never asks for it.
	thinkingXhigh: "#b48ead",
};

interface DemoStep {
	state: BuddyState;
	align: BuddyAlign;
	frames: number;
}

const SCRIPT: DemoStep[] = [
	{ state: "idle", align: "right", frames: 4 },
	{ state: "thinking", align: "right", frames: 8 },
	{ state: "reading", align: "right", frames: 6 },
	{ state: "searching", align: "right", frames: 6 },
	{ state: "writing", align: "right", frames: 6 },
	{ state: "running", align: "right", frames: 6 },
	{ state: "done", align: "right", frames: 5 },
	{ state: "thinking", align: "left", frames: 8 },
	{ state: "error", align: "left", frames: 5 },
	{ state: "idle", align: "left", frames: 4 },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function applyStep(widget: BuddyWidget, step: DemoStep): void {
	widget.setAlign(step.align);
	widget.setState(step.state);
}

async function main(): Promise<void> {
	const theme = new Theme(
		PALETTE as unknown as ConstructorParameters<typeof Theme>[0],
		{} as ConstructorParameters<typeof Theme>[1],
		"truecolor",
	);
	// BuddyWidget only ever calls requestRender(); we drive the frames ourselves.
	const tui = { requestRender: () => {} } as unknown as TUI;
	const widget = new BuddyWidget(tui, theme, "right");
	const width = Math.min(process.stdout.columns || 80, 72);

	process.stdout.write("\x1b[?25l"); // hide cursor
	try {
		let firstFrame = true;
		for (const step of SCRIPT) {
			applyStep(widget, step);
			for (let frame = 0; frame < step.frames; frame += 1) {
				if (!firstFrame) process.stdout.write("\x1b[3A");
				firstFrame = false;
				for (const line of widget.render(width)) {
					process.stdout.write(`\x1b[2K${line}\n`);
				}
				await sleep(FRAME_MS);
			}
		}
	} finally {
		widget.dispose();
		process.stdout.write("\x1b[?25h"); // show cursor
	}
}

await main();
