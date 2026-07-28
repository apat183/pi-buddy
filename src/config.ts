import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getAgentDir } from "@earendil-works/pi-coding-agent";

/** Horizontal alignment of the buddy inside the widget row. Pi itself only
 * offers vertical placement, so this is entirely our own render logic. */
export type BuddyAlign = "left" | "right";

/** Vertical placement, passed straight through to `ctx.ui.setWidget`. */
export type BuddyPlacement = "aboveEditor" | "belowEditor";

export interface BuddyConfig {
	/** Show the buddy widget at all. */
	enabled: boolean;
	/** Which side of the terminal the buddy hugs. */
	align: BuddyAlign;
	/** Above or below the editor. */
	placement: BuddyPlacement;
	/** Replace pi's launch header with the pi-buddy one. */
	header: boolean;
	/** Replace the streaming spinner with the π frames. */
	spinner: boolean;
}

export const DEFAULT_CONFIG: BuddyConfig = {
	enabled: true,
	align: "right",
	placement: "belowEditor",
	header: true,
	spinner: true,
};

export const ALIGNS: readonly BuddyAlign[] = ["left", "right"];
export const PLACEMENTS: readonly BuddyPlacement[] = [
	"aboveEditor",
	"belowEditor",
];

/** `~/.pi/agent/pi-buddy/config.json` by default. */
export function configPath(agentDir: string = getAgentDir()): string {
	return join(agentDir, "pi-buddy", "config.json");
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
	return typeof value === "boolean" ? value : fallback;
}

function pickEnum<T extends string>(
	value: unknown,
	allowed: readonly T[],
	fallback: T,
): T {
	return typeof value === "string" &&
		(allowed as readonly string[]).includes(value)
		? (value as T)
		: fallback;
}

/**
 * Merge arbitrary parsed JSON over the defaults. Never throws: unknown keys are
 * dropped and invalid values fall back to their default.
 */
export function normalizeConfig(raw: unknown): BuddyConfig {
	if (typeof raw !== "object" || raw === null) return { ...DEFAULT_CONFIG };
	const input = raw as Record<string, unknown>;
	return {
		enabled: pickBoolean(input.enabled, DEFAULT_CONFIG.enabled),
		align: pickEnum(input.align, ALIGNS, DEFAULT_CONFIG.align),
		placement: pickEnum(input.placement, PLACEMENTS, DEFAULT_CONFIG.placement),
		header: pickBoolean(input.header, DEFAULT_CONFIG.header),
		spinner: pickBoolean(input.spinner, DEFAULT_CONFIG.spinner),
	};
}

export interface LoadedConfig {
	config: BuddyConfig;
	/** Set when the file existed but could not be read or parsed. */
	error?: string;
}

/** Read config from disk. A missing file is not an error. */
export function loadConfig(file: string = configPath()): LoadedConfig {
	let text: string;
	try {
		text = readFileSync(file, "utf8");
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code === "ENOENT") return { config: { ...DEFAULT_CONFIG } };
		return {
			config: { ...DEFAULT_CONFIG },
			error: `could not read ${file}: ${(error as Error).message}`,
		};
	}
	try {
		return { config: normalizeConfig(JSON.parse(text)) };
	} catch (error) {
		return {
			config: { ...DEFAULT_CONFIG },
			error: `invalid JSON in ${file} (${(error as Error).message}); using defaults`,
		};
	}
}

/** Write config to disk, creating the directory on demand. Returns an error string on failure. */
export function saveConfig(
	config: BuddyConfig,
	file: string = configPath(),
): string | undefined {
	try {
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, `${JSON.stringify(config, null, "\t")}\n`, "utf8");
		return undefined;
	} catch (error) {
		return `could not write ${file}: ${(error as Error).message}`;
	}
}

/** One-line human summary used by `/buddy` and notifications. */
export function describeConfig(config: BuddyConfig): string {
	return [
		`buddy ${config.enabled ? "on" : "off"}`,
		`align ${config.align}`,
		`place ${config.placement === "aboveEditor" ? "above" : "below"}`,
		`header ${config.header ? "on" : "off"}`,
		`spinner ${config.spinner ? "on" : "off"}`,
	].join(" · ");
}
