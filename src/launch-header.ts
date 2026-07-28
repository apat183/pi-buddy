import path from "node:path";
import { type Theme, VERSION } from "@earendil-works/pi-coding-agent";
import {
	type Component,
	truncateToWidth,
	type TUI,
	visibleWidth,
} from "@earendil-works/pi-tui";

const FRAME_MS = 120;
const TOTAL_FRAMES = 16;
const MAX_INNER_WIDTH = 66;
const MIN_WIDTH = 28;

const ACCENT_CYCLE = [
	"accent",
	"borderAccent",
	"thinkingHigh",
	"borderAccent",
] as const;

/** The one-shot animated banner shown above the chat at startup. */
export class LaunchHeader implements Component {
	private readonly tui: TUI;
	private readonly theme: Theme;
	private readonly modelName: string;
	private frame = 0;
	private timer?: ReturnType<typeof setInterval>;

	constructor(tui: TUI, theme: Theme, modelName: string) {
		this.tui = tui;
		this.theme = theme;
		this.modelName = modelName;
		this.timer = setInterval(() => {
			this.frame += 1;
			this.tui.requestRender();
			if (this.frame >= TOTAL_FRAMES) this.stop();
		}, FRAME_MS);
	}

	private stop(): void {
		if (!this.timer) return;
		clearInterval(this.timer);
		this.timer = undefined;
	}

	render(width: number): string[] {
		if (width < MIN_WIDTH) {
			return [
				truncateToWidth(
					this.theme.fg("accent", this.theme.bold("π buddy")),
					width,
				),
				truncateToWidth(this.theme.fg("dim", `pi ${VERSION}`), width),
			];
		}

		const innerWidth = Math.min(MAX_INNER_WIDTH, width - 2);
		const border = (text: string) => this.theme.fg("borderMuted", text);
		const accentToken =
			ACCENT_CYCLE[Math.floor(this.frame / 2) % ACCENT_CYCLE.length] ??
			"accent";
		const mascot = (text: string) => this.theme.fg(accentToken, text);
		const eyes =
			this.frame < TOTAL_FRAMES && this.frame % 6 === 4 ? "— —" : "• •";
		const cwd = path.basename(process.cwd()) || process.cwd();

		const row = (content: string): string => {
			const padding = " ".repeat(
				Math.max(0, innerWidth - visibleWidth(content)),
			);
			return truncateToWidth(
				`${border("│")}${content}${padding}${border("│")}`,
				width,
				"",
			);
		};

		return [
			border(`╭${"─".repeat(innerWidth)}╮`),
			row(
				`${mascot("  ╭─ π ─╮")}   ${this.theme.fg("accent", this.theme.bold("PI BUDDY"))}`,
			),
			row(
				`${mascot(`  │ ${eyes} │`)}   ${this.theme.fg("text", "A tiny agent for the terminal")}`,
			),
			row(
				`${mascot("  ╰─┬─┬─╯")}   ${this.theme.fg("muted", `${this.modelName} · pi ${VERSION}`)}`,
			),
			row(`${this.theme.fg("dim", `  ${cwd}  •  /help for commands`)}`),
			border(`╰${"─".repeat(innerWidth)}╯`),
			"",
		].map((line) => truncateToWidth(line, width, ""));
	}

	invalidate(): void {
		this.tui.requestRender();
	}

	dispose(): void {
		this.stop();
	}
}
