// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	useOpenWorkspace,
	useShowWorkspace,
	WorkspaceProvider,
} from "../workspace-context";
import { clickButton, mountOnCanvas } from "./_mount";

function View() {
	const openWorkspace = useOpenWorkspace();
	return useShowWorkspace() ? (
		<p>Workspace</p>
	) : (
		<button onClick={openWorkspace}>Skip the composer</button>
	);
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

const open = (children: Parameters<typeof mountOnCanvas>[0]) => {
	canvas = mountOnCanvas(children);
	return canvas.render(
		<WorkspaceProvider>
			<View />
		</WorkspaceProvider>,
	);
};

describe("WorkspaceProvider", () => {
	it("opens a project that has a script on its workspace", async () => {
		await open([scene([content("image", "fox", "a red fox")])]);

		expect(document.body.textContent).toBe("Workspace");
	});

	it("opens an empty project on the composer until the user skips it", async () => {
		await open([]);
		expect(document.body.textContent).toBe("Skip the composer");

		await clickButton("Skip the composer");

		expect(document.body.textContent).toBe("Workspace");
	});
});
