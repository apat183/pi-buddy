import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
	configPath,
	DEFAULT_CONFIG,
	describeConfig,
	loadConfig,
	normalizeConfig,
	saveConfig,
} from "../src/config.ts";

/** Every test gets its own directory, so nothing touches the real ~/.pi. */
function withTempDir<T>(run: (dir: string) => T): T {
	const dir = mkdtempSync(join(tmpdir(), "pi-buddy-test-"));
	try {
		return run(dir);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

test("normalizeConfig fills in defaults for missing keys", () => {
	assert.deepEqual(normalizeConfig({}), DEFAULT_CONFIG);
	assert.deepEqual(normalizeConfig({ align: "left" }), {
		...DEFAULT_CONFIG,
		align: "left",
	});
});

test("normalizeConfig rejects junk without throwing", () => {
	assert.deepEqual(normalizeConfig(null), DEFAULT_CONFIG);
	assert.deepEqual(normalizeConfig("nope"), DEFAULT_CONFIG);
	assert.deepEqual(normalizeConfig([1, 2, 3]), DEFAULT_CONFIG);
	assert.deepEqual(
		normalizeConfig({ align: "sideways", placement: 42, enabled: "yes" }),
		DEFAULT_CONFIG,
	);
});

test("normalizeConfig drops unknown keys", () => {
	const result = normalizeConfig({ align: "left", nonsense: true });
	assert.deepEqual(
		Object.keys(result).sort(),
		Object.keys(DEFAULT_CONFIG).sort(),
	);
});

test("a missing config file is not an error", () => {
	withTempDir((dir) => {
		const result = loadConfig(join(dir, "nope", "config.json"));
		assert.deepEqual(result.config, DEFAULT_CONFIG);
		assert.equal(result.error, undefined);
	});
});

test("corrupt JSON falls back to defaults and reports an error", () => {
	withTempDir((dir) => {
		const file = join(dir, "config.json");
		writeFileSync(file, "{ this is not json", "utf8");
		const result = loadConfig(file);
		assert.deepEqual(result.config, DEFAULT_CONFIG);
		assert.match(String(result.error), /invalid JSON/);
	});
});

test("save then load round-trips", () => {
	withTempDir((dir) => {
		const file = join(dir, "nested", "config.json");
		const config = {
			...DEFAULT_CONFIG,
			align: "left" as const,
			placement: "aboveEditor" as const,
			spinner: false,
		};
		assert.equal(saveConfig(config, file), undefined);
		assert.deepEqual(loadConfig(file).config, config);
		assert.ok(
			readFileSync(file, "utf8").endsWith("\n"),
			"file ends with newline",
		);
	});
});

test("configPath lives under the agent dir", () => {
	assert.equal(
		configPath("/tmp/agent-dir"),
		join("/tmp/agent-dir", "pi-buddy", "config.json"),
	);
});

test("describeConfig summarises every setting", () => {
	const summary = describeConfig(DEFAULT_CONFIG);
	assert.equal(
		summary,
		"buddy on · align right · place below · header on · spinner on",
	);
});
