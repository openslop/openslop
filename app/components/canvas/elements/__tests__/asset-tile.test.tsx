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
	menuItems,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import { AssetTile } from "../asset-tile";
import { ViewableTile } from "../asset-tiles";
import { useViewLarger } from "../tile-actions";

const AVATAR = "https://cdn.example/mia.png";
const EDIT = 'button[aria-label="Edit Mia"]';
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
function EditableTile({
	previewUrl,
	...actions
}: Actions & { previewUrl: string }) {
	const largeView = useViewLarger({
		src: previewUrl,
		kind: "image",
		name: "Mia",
	});
	return (
		<>
			<AssetTile
				{...EDITABLE}
				previewUrl={previewUrl}
				menu={largeView.menuItem}
				{...actions}
			/>
			{largeView.dialog}
		</>
	);
}

function renderTile(previewUrl?: string, actions: Actions = {}) {
	canvas.render(
		<Providers>
			{previewUrl ? (
				<EditableTile previewUrl={previewUrl} {...actions} />
			) : (
				<AssetTile {...EDITABLE} {...actions} />
			)}
		</Providers>,
	);
}

const query = (selector: string) => document.body.querySelector(selector);

const viewer = () => document.body.querySelector('[role="dialog"]');

const viewLarger = () => chooseTileMenuItem("Mia", "View larger");

beforeEach(() => {
	canvas = mountOnCanvas();
	store = createProjectStore();
});

afterEach(() => canvas.unmount());

describe("AssetTile", () => {
	it("edits the asset when its face is chosen", async () => {
		renderTile(AVATAR);
		await click(EDIT);

		expect(onEdit).toHaveBeenCalledOnce();
	});

	it("opens the full-size picture from its menu without editing the asset", async () => {
		renderTile(AVATAR);
		await viewLarger();

		expect(onEdit).not.toHaveBeenCalled();
		expect(viewer()?.querySelector("img")?.getAttribute("src")).toBe(AVATAR);
		expect(viewer()?.textContent).toContain("Mia");
	});

	it("closes the larger view on Escape and hands focus back to the menu", async () => {
		renderTile(AVATAR);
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

	it("puts Remove and Delete in the ⋮ after the rest, leaving one corner button", async () => {
		renderTile(AVATAR, { onRemove, onDelete });

		expect(query('button[aria-label="Remove Mia"]')).toBeNull();
		await chooseTileMenuItem("Mia");
		expect(menuItems()).toEqual(["View larger", "Remove", "Delete"]);
	});

	it("deletes from the ⋮", async () => {
		renderTile(AVATAR, { onRemove, onDelete });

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

	it("shows a lone Remove or Delete as the corner button itself", async () => {
		renderTile(undefined, { onDelete });

		expect(query(MENU)).toBeNull();
		await click('button[aria-label="Delete Mia"]');
		expect(onDelete).toHaveBeenCalledOnce();
	});

	it("shows no corner buttons when the tile can be neither removed nor deleted", () => {
		renderTile(AVATAR);

		expect(query('button[aria-label="Remove Mia"]')).toBeNull();
		expect(query('button[aria-label="Delete Mia"]')).toBeNull();
	});

	it("leads the caption with the asset's icon", () => {
		renderTile();
		expect(
			document.body.querySelector('[data-slot="thumbnail-caption"] .icon'),
		).not.toBeNull();
	});

	it("shows no ⋮ when the caller gives it no menu", async () => {
		canvas.render(
			<Providers>
				<AssetTile
					name="Mia"
					previewUrl={AVATAR}
					Icon={User}
					primary={{ label: "Edit Mia", icon: Pencil, onSelect: onEdit }}
				/>
			</Providers>,
		);

		expect(query(MENU)).toBeNull();
		await click(EDIT);
		expect(onEdit).toHaveBeenCalledOnce();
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
		const show = (
			props: Partial<React.ComponentProps<typeof AssetTile>> = {},
		) =>
			canvas.render(
				<Providers>
					<AssetTile {...EDITABLE} previewUrl={AVATAR} {...props} />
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

		it("goes with the picture while a new one generates", () => {
			addAvatar(true);
			show({ job: { state: "generating", startedAt: 0 } });

			expect(badged()).toBe(false);
		});

		it("is left to the element's own badge on an output preview", () => {
			addAvatar(true);
			show({ variant: "output" });

			expect(badged()).toBe(false);
		});
	});

	describe("large, as an output preview", () => {
		const onCancel = vi.fn();
		const renderLarge = (
			props: Partial<React.ComponentProps<typeof AssetTile>> = {},
		) =>
			canvas.render(
				<Providers>
					<AssetTile name="Mia" variant="output" Icon={User} {...props} />
				</Providers>,
			);

		it("has no caption under it", () => {
			renderLarge({ previewUrl: AVATAR });

			expect(query('[data-slot="thumbnail-caption"]')).toBeNull();
		});

		it("cancels a generation from beside its indicator, in place of the menu", async () => {
			renderLarge({ job: { state: "generating", startedAt: 0 }, onCancel });

			expect(query('[role="status"]')).not.toBeNull();
			expect(query(MENU)).toBeNull();
			await click('button[aria-label="Cancel generation"]');
			expect(onCancel).toHaveBeenCalledOnce();
		});
	});
});
