import assert from "node:assert/strict";
import { test } from "node:test";
import {
	faceLines,
	isStaticState,
	LABEL_ROW,
	STATE_STYLE,
	stateForTool,
} from "../src/state.ts";

test("maps write-ish tools to the writing state", () => {
	for (const name of ["Write", "Edit", "str_replace_editor", "apply_patch"]) {
		assert.equal(stateForTool(name), "writing", name);
	}
});

test("maps read, search and shell tools to their own states", () => {
	assert.equal(stateForTool("Read"), "reading");
	assert.equal(stateForTool("read_symbol"), "reading");
	assert.equal(stateForTool("Grep"), "searching");
	assert.equal(stateForTool("symbol_search"), "searching");
	assert.equal(stateForTool("lsp_navigation"), "searching");
	assert.equal(stateForTool("Bash"), "running");
	assert.equal(stateForTool("shell_exec"), "running");
});

test("falls back to working for unknown tools", () => {
	assert.equal(stateForTool("todo"), "working");
	assert.equal(stateForTool(""), "working");
});

test("write wins over read for tools whose name contains both", () => {
	// "read_file_and_write" must not flicker between two states.
	assert.equal(stateForTool("read_file_and_write"), "writing");
});

test("only idle, done and error hold still", () => {
	assert.equal(isStaticState("idle"), true);
	assert.equal(isStaticState("done"), true);
	assert.equal(isStaticState("error"), true);
	assert.equal(isStaticState("thinking"), false);
	assert.equal(isStaticState("writing"), false);
});

test("every state has a label and at least one eye frame", () => {
	for (const [state, style] of Object.entries(STATE_STYLE)) {
		assert.ok(style.label.length > 0, `${state} needs a label`);
		assert.ok(style.eyes.length > 0, `${state} needs eye frames`);
		for (const eyes of style.eyes) {
			assert.equal(eyes.length, 3, `${state} eye frame "${eyes}" must be 3 wide`);
		}
	}
});

test("the face is three rows and the label sits beside the eyes", () => {
	const face = faceLines("• •");
	assert.equal(face.length, 3);
	assert.ok(face[LABEL_ROW]?.includes("• •"));
});
