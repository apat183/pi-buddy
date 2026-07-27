import assert from "node:assert/strict";
import { test } from "node:test";
import { completeCommand, parseCommand } from "../src/commands.ts";

/** Assert the arguments produce a config patch, and return it. */
function patchOf(args: string) {
	const outcome = parseCommand(args);
	assert.equal(outcome.kind, "patch", `"${args}" should produce a patch`);
	return outcome.kind === "patch" ? outcome.patch : undefined;
}

test("no argument shows the current settings", () => {
	assert.deepEqual(parseCommand(""), { kind: "show" });
	assert.deepEqual(parseCommand("   "), { kind: "show" });
});

test("on and off toggle the buddy", () => {
	assert.deepEqual(patchOf("on"), { enabled: true });
	assert.deepEqual(patchOf("off"), { enabled: false });
});

test("align accepts left and right only", () => {
	assert.deepEqual(patchOf("align left"), { align: "left" });
	assert.deepEqual(patchOf("align RIGHT"), { align: "right" });
	assert.equal(parseCommand("align sideways").kind, "usage");
	assert.equal(parseCommand("align").kind, "usage");
});

test("place maps friendly words to pi's placement values", () => {
	assert.deepEqual(patchOf("place above"), { placement: "aboveEditor" });
	assert.deepEqual(patchOf("place below"), { placement: "belowEditor" });
	assert.deepEqual(patchOf("placement above"), { placement: "aboveEditor" });
	assert.equal(parseCommand("place sideways").kind, "usage");
});

test("header and spinner take on/off", () => {
	assert.deepEqual(patchOf("header on"), { header: true });
	assert.deepEqual(patchOf("header off"), { header: false });
	assert.deepEqual(patchOf("spinner off"), { spinner: false });
	assert.equal(parseCommand("header maybe").kind, "usage");
});

test("header-reset stays supported as an alias", () => {
	assert.deepEqual(patchOf("header-reset"), { header: false });
});

test("unknown verbs fall back to usage", () => {
	assert.equal(parseCommand("wat").kind, "usage");
});

test("extra whitespace is tolerated", () => {
	assert.deepEqual(patchOf("  align   left  "), { align: "left" });
});

test("completions are offered while the argument is incomplete", () => {
	const all = completeCommand("");
	assert.ok(all && all.length > 0);
	const partial = completeCommand("ali");
	assert.deepEqual(
		partial?.map((item) => item.value),
		["align left", "align right"],
	);
});

// Regression: an open popup makes pi's editor treat Enter as "accept
// suggestion", so a complete argument must offer nothing or the command can
// never be submitted.
test("a complete argument offers no completions", () => {
	assert.equal(completeCommand("align left"), null);
	assert.equal(completeCommand("off"), null);
	assert.equal(completeCommand("reset"), null);
	assert.equal(completeCommand("nonsense"), null);
});

test("every completion parses to a real action", () => {
	for (const item of completeCommand("") ?? []) {
		assert.notEqual(parseCommand(item.value).kind, "usage", item.value);
	}
});
