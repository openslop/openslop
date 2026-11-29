// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import {
	useShowWorkspace,
	WorkspaceProvider,
} from "@/app/components/canvas/workspace-context";
import { EditorPanelProvider, useEditorPanel } from "../editor-panel-context";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function OpenMedia() {
	const { setActive } = useEditorPanel();
	const showWorkspace = useShowWorkspace();
	return (
		<button type="button" onClick={() => setActive("media")}>
			{showWorkspace ? "workspace" : "composer"}
		</button>
	);
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("EditorPanelProvider", () => {
	it("shows the workspace when a panel opens from the composer", async () => {
		canvas = mountOnCanvas();
		await canvas.render(
			<WorkspaceProvider>
				<EditorPanelProvider>
					<OpenMedia />
				</EditorPanelProvider>
			</WorkspaceProvider>,
		);
		expect(document.body.textContent).toBe("composer");

		await click("button");

		expect(document.body.textContent).toBe("workspace");
	});
});
