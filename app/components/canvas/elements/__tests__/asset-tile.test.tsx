// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { Pencil, User } from "@/components/ui/icon";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import {
	chooseTileMenuItem,
	click,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import { AssetTile } from "../asset-tile";
import { ViewableTile } from "../asset-tiles";
import { useViewLarger } from "../tile-actions";

const AVATAR = "https://cdn.example/mia.png";
const MENU = 'button[aria-label="More actions for Mia"]';

const onEdit = vi.fn();
let canvas: ReturnType<typeof mountOnCanvas>;
let store: ReturnType<typeof createProjectStore>;

const Providers = ({ children }: { children: React.ReactNode }) => (
	<ProjectStoreProvider store={store}>
		<TooltipProvider>{children}</TooltipProvider>
	</ProjectStoreProvider>
);

const onRemove = vi.fn();
const onDelete = vi.fn();

type Actions = { onRemove?: () => void; onDelete?: () => void };

const EDITABLE = {
	name: "Mia",
	Icon: User,
	primary: { label: "Edit Mia", icon: Pencil, onSelect: onEdit },
};

/** An editable tile that keeps View larger in its ⋮, as callers whose face has a job do. */
function EditableTile(actions: Actions) {
	const largeView = useViewLarger({
		src: AVATAR,
		kind: "image",
		name: "Mia",
	});
	return (
		<>
			<AssetTile
				{...EDITABLE}
				previewUrl={AVATAR}
				menu={largeView.menuItem}
				{...actions}
			/>
			{largeView.dialog}
		</>
	);
}

const renderTile = (actions: Actions = {}) =>
	canvas.render(
		<Providers>
			<EditableTile {...actions} />
		</Providers>,
	);

const query = (selector: string) => document.body.querySelector(selector);

const viewer = () => document.body.querySelector('[role="dialog"]');

const viewLarger = () => chooseTileMenuItem("Mia", "View larger");

beforeEach(() => {
	canvas = mountOnCanvas();
	store = createProjectStore();
});

afterEach(() => canvas.unmount());

describe("AssetTile", () => {
	it("opens the full-size picture from its menu without editing the asset", async () => {
		renderTile();
		await viewLarger();

		expect(onEdit).not.toHaveBeenCalled();
		expect(viewer()?.querySelector("img")?.getAttribute("src")).toBe(AVATAR);
		expect(viewer()?.textContent).toContain("Mia");
	});

	it("closes the larger view on Escape and hands focus back to the menu", async () => {
		renderTile();
		await viewLarger();
		await act(async () => {
			document.activeElement?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
			);
		});
		await act(() => new Promise((resolve) => setTimeout(resolve)));

		expect(viewer()).toBeNull();
		expect(document.activeElement).toBe(document.body.querySelector(MENU));
	});

	it("deletes from the ⋮", async () => {
		renderTile({ onRemove, onDelete });

		await chooseTileMenuItem("Mia", "Delete");

		expect(onDelete).toHaveBeenCalledOnce();
		expect(onEdit).not.toHaveBeenCalled();
	});

	it("opens larger from the face of a viewable tile", async () => {
		canvas.render(
			<Providers>
				<ViewableTile
					name="Mia"
					previewUrl={AVATAR}
					context="Character"
					Icon={User}
					onRemove={onRemove}
				/>
			</Providers>,
		);

		expect(query(MENU)).toBeNull();
		await click('button[aria-label="View Mia larger"]');
		expect(viewer()?.querySelector("img")?.getAttribute("src")).toBe(AVATAR);
		expect(query('button[aria-label="Remove Mia"]')).not.toBeNull();
	});

	describe("the Uploaded badge", () => {
		const badged = () =>
			document.body.textContent.includes("Uploaded, not generated");
		const addAvatar = (uploaded?: boolean) =>
			act(() =>
				store
					.getState()
					.addMedia([
						{ kind: "image", name: "mia.png", url: AVATAR, uploaded },
					]),
			);
		const show = () =>
			canvas.render(
				<Providers>
					<AssetTile {...EDITABLE} previewUrl={AVATAR} />
				</Providers>,
			);

		it("shows once the picture is an upload in the project's media", () => {
			show();
			expect(badged()).toBe(false);

			addAvatar(true);
			expect(badged()).toBe(true);
		});

		it("stays off a generated picture", () => {
			show();
			addAvatar();

			expect(badged()).toBe(false);
		});
	});
});
