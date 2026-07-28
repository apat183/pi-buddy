import type { Theme } from "@earendil-works/pi-coding-agent";
import {
	type Component,
	truncateToWidth,
	type TUI,
} from "@earendil-works/pi-tui";
import type { BuddyAlign } from "./config.ts";
import { layoutBuddy } from "./layout.ts";
import {
	type BuddyState,
	faceLines,
	STATE_STYLE,
	STATIC_STATES,
} from "./state.ts";

const FRAME_MS = 180;

/** The animated buddy that lives beside the editor. */
export class BuddyWidget implements Component {
	private readonly tui: TUI;
	private readonly theme: Theme;
	private state: BuddyState = "idle";
	private align: BuddyAlign;
	private frame = 0;
	private timer?: ReturnType<typeof setInterval>;

	constructor(tui: TUI, theme: Theme, align: BuddyAlign) {
		this.tui = tui;
		this.theme = theme;
		this.align = align;
	}

	setState(state: BuddyState): void {
		if (this.state === state) return;
		this.state = state;
		this.frame = 0;
		if (STATIC_STATES.includes(state)) this.stopAnimation();
		else this.startAnimation();
		this.tui.requestRender();
	}

	setAlign(align: BuddyAlign): void {
		if (this.align === align) return;
		this.align = align;
		this.tui.requestRender();
	}

	private startAnimation(): void {
		if (this.timer) return;
		this.timer = setInterval(() => {
			this.frame += 1;
			this.tui.requestRender();
		}, FRAME_MS);
	}

	private stopAnimation(): void {
		if (!this.timer) return;
		clearInterval(this.timer);
		this.timer = undefined;
	}

	render(width: number): string[] {
		const style = STATE_STYLE[this.state];
		const eyes = style.eyes[this.frame % style.eyes.length] ?? "• •";
		const paint = (text: string) => this.theme.fg(style.color, text);
		const layout = layoutBuddy({
			face: faceLines(eyes),
			label: style.label,
			align: this.align,
			width,
		});
		return layout.lines.map((line) =>
			truncateToWidth(
				`${line.indent}${paint(line.before)}${paint(line.face)}${paint(line.after)}`,
				width,
				"",
			),
		);
	}

	invalidate(): void {
		this.tui.requestRender();
	}

	dispose(): void {
		this.stopAnimation();
	}
}
