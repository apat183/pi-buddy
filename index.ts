import path from "node:path";
import {
	VERSION,
	type ExtensionAPI,
	type ExtensionContext,
	type Theme,
} from "@earendil-works/pi-coding-agent";
import {
	truncateToWidth,
	visibleWidth,
	type Component,
	type TUI,
} from "@earendil-works/pi-tui";

type BuddyState =
	| "idle"
	| "thinking"
	| "reading"
	| "searching"
	| "writing"
	| "running"
	| "working"
	| "done"
	| "error";
type ColorToken =
	| "accent"
	| "border"
	| "borderAccent"
	| "success"
	| "error"
	| "warning"
	| "muted";

const STATE_STYLE: Record<
	BuddyState,
	{ label: string; color: ColorToken; eyes: string[] }
> = {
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

class LaunchHeader implements Component {
	private frame = 0;
	private timer?: ReturnType<typeof setInterval>;

	constructor(
		private readonly tui: TUI,
		private readonly theme: Theme,
		private readonly modelName: string,
	) {
		this.timer = setInterval(() => {
			this.frame += 1;
			this.tui.requestRender();
			if (this.frame >= 16) this.stop();
		}, 120);
	}

	private stop(): void {
		if (!this.timer) return;
		clearInterval(this.timer);
		this.timer = undefined;
	}

	render(width: number): string[] {
		if (width < 28) {
			return [
				truncateToWidth(
					this.theme.fg("accent", this.theme.bold("π buddy")),
					width,
				),
				truncateToWidth(this.theme.fg("dim", `pi ${VERSION}`), width),
			];
		}

		const innerWidth = Math.min(66, width - 2);
		const border = (text: string) => this.theme.fg("borderMuted", text);
		const accentToken =
			(["accent", "borderAccent", "thinkingHigh", "borderAccent"] as const)[
				Math.floor(this.frame / 2) % 4
			] ?? "accent";
		const mascot = (text: string) => this.theme.fg(accentToken, text);
		const eyes = this.frame < 16 && this.frame % 6 === 4 ? "— —" : "• •";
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

class BuddyWidget implements Component {
	private state: BuddyState = "idle";
	private frame = 0;
	private timer?: ReturnType<typeof setInterval>;

	constructor(
		private readonly tui: TUI,
		private readonly theme: Theme,
	) {}

	setState(state: BuddyState): void {
		if (this.state === state) return;
		this.state = state;
		this.frame = 0;
		if (state === "idle" || state === "done" || state === "error") {
			this.stopAnimation();
		} else {
			this.startAnimation();
		}
		this.tui.requestRender();
	}

	private startAnimation(): void {
		if (this.timer) return;
		this.timer = setInterval(() => {
			this.frame += 1;
			this.tui.requestRender();
		}, 180);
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
		const lines = [
			paint(" ╭─ π ─╮"),
			`${paint(` │ ${eyes} │`)}  ${this.theme.fg(style.color, style.label)}`,
			paint(" ╰─┬─┬─╯"),
		];
		const blockWidth = Math.max(...lines.map((line) => visibleWidth(line)));
		const leftPadding = " ".repeat(Math.max(0, width - blockWidth));
		return lines.map((line) =>
			truncateToWidth(`${leftPadding}${line}`, width, ""),
		);
	}

	invalidate(): void {
		this.tui.requestRender();
	}

	dispose(): void {
		this.stopAnimation();
	}
}

function stateForTool(toolName: string): BuddyState {
	const name = toolName.toLowerCase();
	if (/write|edit|replace|patch/.test(name)) return "writing";
	if (/\bread\b/.test(name)) return "reading";
	if (/grep|find|search|glob|lens|navigation/.test(name)) return "searching";
	if (/bash|shell|exec|command/.test(name)) return "running";
	return "working";
}

class BuddyController {
	private enabled = true;
	private buddy?: BuddyWidget;
	private settleTimer?: ReturnType<typeof setTimeout>;
	private readonly activeTools = new Map<string, BuddyState>();

	sessionStarted(ctx: ExtensionContext): void {
		if (ctx.mode !== "tui") return;
		this.installHeader(ctx);
		this.installBuddy(ctx);
		ctx.ui.setTitle(`π buddy — ${path.basename(ctx.cwd)}`);
	}

	agentStarted(): void {
		this.clearSettleTimer();
		this.activeTools.clear();
		this.setState("thinking");
	}

	toolStarted(toolCallId: string, toolName: string): void {
		this.clearSettleTimer();
		const state = stateForTool(toolName);
		this.activeTools.set(toolCallId, state);
		this.setState(state);
	}

	toolEnded(toolCallId: string, isError: boolean): void {
		this.activeTools.delete(toolCallId);
		this.clearSettleTimer();

		if (isError) {
			this.setState("error");
		} else if (this.activeTools.size === 0) {
			this.setState("done");
		} else {
			this.setState(this.latestActiveState("thinking"));
			return;
		}

		this.settleTimer = setTimeout(() => {
			this.settleTimer = undefined;
			this.setState(
				this.activeTools.size > 0
					? this.latestActiveState("working")
					: "thinking",
			);
		}, 650);
	}

	agentSettled(): void {
		this.clearSettleTimer();
		this.activeTools.clear();
		this.setState("idle");
	}

	shutdown(ctx: ExtensionContext): void {
		this.clearSettleTimer();
		this.activeTools.clear();
		this.buddy?.dispose();
		this.buddy = undefined;
		if (ctx.mode !== "tui") return;
		ctx.ui.setWidget("pi-buddy", undefined);
		ctx.ui.setWorkingIndicator();
	}

	handleCommand(args: string, ctx: ExtensionContext): void {
		if (ctx.mode !== "tui") return;
		const action = args.trim().toLowerCase();
		if (action === "off") return this.disable(ctx);
		if (action === "on") return this.enable(ctx);
		if (action === "header") return this.installHeader(ctx);
		if (action === "header-reset") return ctx.ui.setHeader(undefined);
		ctx.ui.notify("Usage: /buddy [on|off|header|header-reset]", "info");
	}

	private latestActiveState(fallback: BuddyState): BuddyState {
		return [...this.activeTools.values()].at(-1) ?? fallback;
	}

	private clearSettleTimer(): void {
		if (!this.settleTimer) return;
		clearTimeout(this.settleTimer);
		this.settleTimer = undefined;
	}

	private setState(state: BuddyState): void {
		if (this.enabled) this.buddy?.setState(state);
	}

	private installHeader(ctx: ExtensionContext): void {
		const modelName = ctx.model?.id ?? "choose a model";
		ctx.ui.setHeader((tui, theme) => new LaunchHeader(tui, theme, modelName));
	}

	private installBuddy(ctx: ExtensionContext): void {
		if (!this.enabled) return;
		ctx.ui.setWidget(
			"pi-buddy",
			(tui, theme) => {
				this.buddy = new BuddyWidget(tui, theme);
				return this.buddy;
			},
			{ placement: "belowEditor" },
		);
		const color = (text: string) => ctx.ui.theme.fg("accent", text);
		ctx.ui.setWorkingIndicator({
			frames: [color("π  "), color("π· "), color("π··"), color("π· ")],
			intervalMs: 130,
		});
	}

	private disable(ctx: ExtensionContext): void {
		this.enabled = false;
		this.clearSettleTimer();
		ctx.ui.setWidget("pi-buddy", undefined);
		ctx.ui.setWorkingIndicator();
		this.buddy = undefined;
		ctx.ui.notify("Pi buddy is taking a nap.", "info");
	}

	private enable(ctx: ExtensionContext): void {
		this.enabled = true;
		this.installBuddy(ctx);
		ctx.ui.notify("Pi buddy is back.", "info");
	}
}

export default function piBuddyExtension(pi: ExtensionAPI) {
	const controller = new BuddyController();
	pi.on("session_start", (_event, ctx) => controller.sessionStarted(ctx));
	pi.on("agent_start", () => controller.agentStarted());
	pi.on("tool_execution_start", (event) =>
		controller.toolStarted(event.toolCallId, event.toolName),
	);
	pi.on("tool_execution_end", (event) =>
		controller.toolEnded(event.toolCallId, event.isError),
	);
	pi.on("agent_settled", () => controller.agentSettled());
	pi.on("session_shutdown", (_event, ctx) => controller.shutdown(ctx));
	pi.registerCommand("buddy", {
		description: "Control the Pi buddy: on, off, header, or header-reset",
		handler: (args, ctx) => controller.handleCommand(args, ctx),
	});
}
