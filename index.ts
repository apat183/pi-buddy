import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { completeCommand, handleCommand } from "./src/commands.ts";
import { BuddyController } from "./src/controller.ts";

/**
 * pi-buddy — an animated π mascot for pi.
 *
 * Adds a launch header, a state-reactive widget beside the editor and a custom
 * working spinner. Everything is configurable through `/buddy` and persisted to
 * `~/.pi/agent/pi-buddy/config.json`.
 */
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
		description:
			"Configure the pi buddy (on, off, align, place, header, config)",
		getArgumentCompletions: (prefix) => completeCommand(prefix),
		handler: (args, ctx) => handleCommand(controller, args, ctx),
	});
}
