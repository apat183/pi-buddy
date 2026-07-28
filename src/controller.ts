import path from "node:path";
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import { BuddyWidget } from "./buddy-widget.ts";
import {
	type BuddyConfig,
	type BuddyPlacement,
	configPath,
	DEFAULT_CONFIG,
	loadConfig,
	saveConfig,
} from "./config.ts";
import { LaunchHeader } from "./launch-header.ts";
import { type BuddyState, stateForTool } from "./state.ts";

const WIDGET_KEY = "pi-buddy";
const SETTLE_MS = 650;
const SPINNER_MS = 130;

/** Owns the buddy's lifecycle: config, widget, header, spinner and state machine. */
export class BuddyController {
	private config: BuddyConfig = { ...DEFAULT_CONFIG };
	private widget?: BuddyWidget;
	private appliedPlacement?: BuddyPlacement;
	private state: BuddyState = "idle";
	private settleTimer?: ReturnType<typeof setTimeout>;
	private readonly activeTools = new Map<string, BuddyState>();
	private readonly file: string;

	constructor(file: string = configPath()) {
		this.file = file;
	}

	getConfig(): BuddyConfig {
		return { ...this.config };
	}

	// --- lifecycle ---------------------------------------------------------

	sessionStarted(ctx: ExtensionContext): void {
		if (ctx.mode !== "tui") return;
		const { config, error } = loadConfig(this.file);
		this.config = config;
		if (error) ctx.ui.notify(`pi-buddy: ${error}`, "warning");
		this.applyAll(ctx);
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
		}, SETTLE_MS);
	}

	agentSettled(): void {
		this.clearSettleTimer();
		this.activeTools.clear();
		this.setState("idle");
	}

	shutdown(ctx: ExtensionContext): void {
		this.clearSettleTimer();
		this.activeTools.clear();
		this.widget?.dispose();
		this.widget = undefined;
		this.appliedPlacement = undefined;
		if (ctx.mode !== "tui") return;
		ctx.ui.setWidget(WIDGET_KEY, undefined);
		ctx.ui.setWorkingIndicator();
		// Previously the custom header survived teardown, so the extension could
		// never be fully undone. Always restore pi's own header.
		ctx.ui.setHeader(undefined);
	}

	// --- config ------------------------------------------------------------

	/** Persist a config patch and re-apply it live. Returns an error string on write failure. */
	update(
		ctx: ExtensionContext,
		patch: Partial<BuddyConfig>,
	): string | undefined {
		this.config = { ...this.config, ...patch };
		this.applyAll(ctx);
		return saveConfig(this.config, this.file);
	}

	reset(ctx: ExtensionContext): string | undefined {
		return this.update(ctx, { ...DEFAULT_CONFIG });
	}

	private applyAll(ctx: ExtensionContext): void {
		if (ctx.mode !== "tui") return;
		this.applyHeader(ctx);
		this.applyWidget(ctx);
		this.applySpinner(ctx);
	}

	// `enabled` is the master switch: turning the buddy off must undo every
	// visible change the extension makes, header included.
	private applyHeader(ctx: ExtensionContext): void {
		if (!this.config.enabled || !this.config.header) {
			ctx.ui.setHeader(undefined);
			return;
		}
		const modelName = ctx.model?.id ?? "choose a model";
		ctx.ui.setHeader((tui, theme) => new LaunchHeader(tui, theme, modelName));
	}

	private applyWidget(ctx: ExtensionContext): void {
		if (!this.config.enabled) {
			this.widget?.dispose();
			this.widget = undefined;
			this.appliedPlacement = undefined;
			ctx.ui.setWidget(WIDGET_KEY, undefined);
			return;
		}
		// An alignment-only change is applied in place, so the buddy keeps its
		// current state and animation instead of being torn down and rebuilt.
		if (this.widget && this.appliedPlacement === this.config.placement) {
			this.widget.setAlign(this.config.align);
			return;
		}
		const align = this.config.align;
		const state = this.state;
		this.widget?.dispose();
		this.appliedPlacement = this.config.placement;
		ctx.ui.setWidget(
			WIDGET_KEY,
			(tui, theme) => {
				const widget = new BuddyWidget(tui, theme, align);
				widget.setState(state);
				this.widget = widget;
				return widget;
			},
			{ placement: this.config.placement },
		);
	}

	private applySpinner(ctx: ExtensionContext): void {
		if (!this.config.enabled || !this.config.spinner) {
			ctx.ui.setWorkingIndicator();
			return;
		}
		const color = (text: string) => ctx.ui.theme.fg("accent", text);
		ctx.ui.setWorkingIndicator({
			frames: [color("π  "), color("π· "), color("π··"), color("π· ")],
			intervalMs: SPINNER_MS,
		});
	}

	// --- internals ---------------------------------------------------------

	private latestActiveState(fallback: BuddyState): BuddyState {
		return [...this.activeTools.values()].at(-1) ?? fallback;
	}

	private clearSettleTimer(): void {
		if (!this.settleTimer) return;
		clearTimeout(this.settleTimer);
		this.settleTimer = undefined;
	}

	private setState(state: BuddyState): void {
		this.state = state;
		if (this.config.enabled) this.widget?.setState(state);
	}
}
