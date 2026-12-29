// @vitest-environment happy-dom

import { act } from "react";
import { Editor, Transforms } from "slate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import { requireElement } from "@/lib/canvas/editor-ops";
import { withNameRefs } from "@/lib/canvas/editor/with-name-refs";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { MentionEditable } from "../mention-editable";

let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(async () => {
	canvas = mountOnCanvas([
		asset("asset_avatar", { name: "Mia" }),
		asset("asset_avatar", { name: "Milo" }),
		content("image", "i", "a portrait of @mi"),
	]);
	withNameRefs(canvas.editor);
	await canvas.render(
		<GenerationQueueProvider initialState={{}} storage={noHistory}>
			<MentionEditable />
		</GenerationQueueProvider>,
	);
	await act(async () =>
		Transforms.select(canvas.editor, Editor.end(canvas.editor, [])),
	);
});

afterEach(() => canvas.unmount());

const prompt = () => getElementBodyText(requireElement(canvas.editor, "i")[0]);

const press = (key: string) =>
	act(async () => {
		document.body
			.querySelector("[data-slate-editor]")
			?.dispatchEvent(
				new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
			);
	});

describe("MentionEditable", () => {
	it("names the asset the arrow keys and Enter pick from the @ menu", async () => {
		await press("ArrowDown");
		await press("Enter");

		expect(prompt()).toBe("a portrait of {{Milo}}");
	});

	it("names the asset clicked in the @ menu", async () => {
		await click('[role="option"]');

		expect(prompt()).toBe("a portrait of {{Mia}}");
	});

	it("closes the @ menu on Escape, leaving what was typed", async () => {
		expect(document.querySelector('[role="option"]')).not.toBeNull();

		await press("Escape");

		expect(document.querySelector('[role="option"]')).toBeNull();
		expect(prompt()).toBe("a portrait of @mi");
	});
});
