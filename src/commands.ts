import type { ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import type { AutocompleteItem } from "@earendil-works/pi-tui";
import type { BuddyConfig } from "./config.ts";
import { describeConfig } from "./config.ts";
import type { BuddyController } from "./controller.ts";

export const USAGE = [
	"/buddy                  show current settings",
	"/buddy config           interactive settings picker",
	"/buddy on | off         show or hide the buddy",
	"/buddy align left|right which side the buddy hugs",
	"/buddy place above|below   position relative to the editor",
	"/buddy header on|off    custom launch header",
	"/buddy spinner on|off   custom working spinner",
	"/buddy reset            restore defaults",
].join("\n");

const COMPLETIONS: AutocompleteItem[] = [
	{
		value: "config",
		label: "config",
		description: "interactive settings picker",
	},
	{ value: "on", label: "on", description: "show the buddy" },
	{ value: "off", label: "off", description: "hide the buddy" },
	{
		value: "align left",
		label: "align left",
		description: "hug the left edge",
	},
	{
		value: "align right",
		label: "align right",
		description: "hug the right edge",
	},
	{
		value: "place above",
		label: "place above",
		description: "above the editor",
	},
	{
		value: "place below",
		label: "place below",
		description: "below the editor",
	},
	{
		value: "header on",
		label: "header on",
		description: "custom launch header",
	},
	{
		value: "header off",
		label: "header off",
		description: "pi's default header",
	},
	{ value: "spinner on", label: "spinner on", description: "π spinner frames" },
	{
		value: "spinner off",
		label: "spinner off",
		description: "pi's default spinner",
	},
	{ value: "reset", label: "reset", description: "restore defaults" },
];

/**
 * Argument completions for `/buddy `.
 *
 * Returns null once the argument is already a complete option. While the
 * suggestion popup is open pi's editor treats Enter as "accept the
 * suggestion", so leaving it open on an exact match swallows the keypress
 * that was meant to run the command.
 */
export function completeCommand(prefix: string): AutocompleteItem[] | null {
	const needle = prefix.trim().toLowerCase();
	if (!needle) return COMPLETIONS;
	const matches = COMPLETIONS.filter(
		(item) => item.value.startsWith(needle) && item.value !== needle,
	);
	return matches.length > 0 ? matches : null;
}

type Outcome =
	| { kind: "patch"; patch: Partial<BuddyConfig>; message: string }
	| { kind: "reset" }
	| { kind: "show" }
	| { kind: "config" }
	| { kind: "usage"; message?: string };

function onOff(value: string | undefined): boolean | undefined {
	if (value === "on" || value === "true" || value === "yes") return true;
	if (value === "off" || value === "false" || value === "no") return false;
	return undefined;
}

type CommandParser = (value: string | undefined) => Outcome;

function parseAlign(value: string | undefined): Outcome {
	if (value !== "left" && value !== "right")
		return { kind: "usage", message: "Usage: /buddy align left|right" };
	return {
		kind: "patch",
		patch: { align: value },
		message: `Buddy aligned ${value}.`,
	};
}

function parsePlacement(value: string | undefined): Outcome {
	if (value !== "above" && value !== "below")
		return { kind: "usage", message: "Usage: /buddy place above|below" };
	return {
		kind: "patch",
		patch: {
			placement: value === "above" ? "aboveEditor" : "belowEditor",
		},
		message: `Buddy moved ${value} the editor.`,
	};
}

function parseHeader(value: string | undefined): Outcome {
	const enabled = onOff(value);
	if (enabled === undefined)
		return { kind: "usage", message: "Usage: /buddy header on|off" };
	return {
		kind: "patch",
		patch: { header: enabled },
		message: enabled ? "Launch header enabled." : "Launch header disabled.",
	};
}

function parseSpinner(value: string | undefined): Outcome {
	const enabled = onOff(value);
	if (enabled === undefined)
		return { kind: "usage", message: "Usage: /buddy spinner on|off" };
	return {
		kind: "patch",
		patch: { spinner: enabled },
		message: enabled ? "Custom spinner enabled." : "Custom spinner restored.",
	};
}

const COMMAND_PARSERS: Readonly<Record<string, CommandParser>> = {
	config: () => ({ kind: "config" }),
	settings: () => ({ kind: "config" }),
	show: () => ({ kind: "show" }),
	status: () => ({ kind: "show" }),
	reset: () => ({ kind: "reset" }),
	on: () => ({
		kind: "patch",
		patch: { enabled: true },
		message: "Pi buddy is back.",
	}),
	off: () => ({
		kind: "patch",
		patch: { enabled: false },
		message: "Pi buddy is taking a nap.",
	}),
	align: parseAlign,
	place: parsePlacement,
	placement: parsePlacement,
	header: parseHeader,
	// Backwards-compatible alias from the pre-config command set.
	"header-reset": () => ({
		kind: "patch",
		patch: { header: false },
		message: "Launch header disabled.",
	}),
	spinner: parseSpinner,
};

/**
 * Pure parser for `/buddy …` arguments. Kept free of UI so it can be tested
 * without an ExtensionContext.
 */
export function parseCommand(args: string): Outcome {
	const [verb, value] = args.trim().toLowerCase().split(/\s+/);
	if (!verb) return { kind: "show" };
	const parser = COMMAND_PARSERS[verb];
	return (
		parser?.(value) ?? {
			kind: "usage",
			message: `Unknown option "${verb}".`,
		}
	);
}

const PICKER_DONE = "Done";

function pickerOptions(config: BuddyConfig): string[] {
	return [
		`Buddy: ${config.enabled ? "on" : "off"}`,
		`Align: ${config.align}`,
		`Placement: ${config.placement === "aboveEditor" ? "above editor" : "below editor"}`,
		`Header: ${config.header ? "on" : "off"}`,
		`Spinner: ${config.spinner ? "on" : "off"}`,
		"Reset to defaults",
		PICKER_DONE,
	];
}

function patchForChoice(
	choice: string,
	config: BuddyConfig,
): Partial<BuddyConfig> | "reset" | undefined {
	if (choice.startsWith("Buddy:")) return { enabled: !config.enabled };
	if (choice.startsWith("Align:"))
		return { align: config.align === "left" ? "right" : "left" };
	if (choice.startsWith("Placement:"))
		return {
			placement:
				config.placement === "aboveEditor" ? "belowEditor" : "aboveEditor",
		};
	if (choice.startsWith("Header:")) return { header: !config.header };
	if (choice.startsWith("Spinner:")) return { spinner: !config.spinner };
	if (choice.startsWith("Reset")) return "reset";
	return undefined;
}

/** Toggle-style settings menu; loops until the user picks Done or dismisses it. */
export async function runPicker(
	controller: BuddyController,
	ctx: ExtensionCommandContext,
): Promise<void> {
	for (;;) {
		const config = controller.getConfig();
		const choice = await ctx.ui.select(
			"pi-buddy settings",
			pickerOptions(config),
		);
		if (choice === undefined || choice === PICKER_DONE) return;
		const patch = patchForChoice(choice, config);
		if (patch === undefined) return;
		const error =
			patch === "reset" ? controller.reset(ctx) : controller.update(ctx, patch);
		if (error) {
			ctx.ui.notify(`pi-buddy: ${error}`, "error");
			return;
		}
	}
}

/** `/buddy` entry point. */
export async function handleCommand(
	controller: BuddyController,
	args: string,
	ctx: ExtensionCommandContext,
): Promise<void> {
	if (ctx.mode !== "tui") return;
	const outcome = parseCommand(args);

	switch (outcome.kind) {
		case "show":
			ctx.ui.notify(describeConfig(controller.getConfig()), "info");
			return;
		case "config":
			await runPicker(controller, ctx);
			return;
		case "usage":
			if (outcome.message) ctx.ui.notify(outcome.message, "warning");
			ctx.ui.notify(USAGE, "info");
			return;
		case "reset": {
			const error = controller.reset(ctx);
			ctx.ui.notify(
				error ? `pi-buddy: ${error}` : "Pi buddy settings reset.",
				error ? "error" : "info",
			);
			return;
		}
		case "patch": {
			const error = controller.update(ctx, outcome.patch);
			ctx.ui.notify(
				error ? `pi-buddy: ${error}` : outcome.message,
				error ? "error" : "info",
			);
			return;
		}
		default: {
			const exhaustive: never = outcome;
			return exhaustive;
		}
	}
}
