"use client";

import type { ReactNode } from "react";
import { ActionMenu } from "@/components/ui/action-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Palette, StockAlt, Upload } from "@/components/ui/icon";
import {
	ASSET_KIND_SPECS,
	ASSET_KINDS,
	type AssetKind,
} from "@/lib/canvas/assets";
import { useNamesOfKind, useHasAsset } from "@/lib/canvas/use-assets";
import { useMediaUpload } from "@/lib/project/use-media-upload";
import { useReferenceImages } from "../hooks/use-reference-images";
import {
	ArtStyleAssetTile,
	NamedAssetTile,
	ReferenceTile,
} from "../elements/asset-tiles";
import { useAssetEditors } from "../elements/asset-edit-context";
import { ASSET_KIND_ICONS } from "../elements/asset-kinds";
import { uploadingTiles } from "../elements/uploading-tile";
import { NoReferenceImages } from "../elements/reference-images";
import { useEditorPanel } from "./editor-panel-context";
import { PagedTiles } from "./paged-tiles";
import { PanelCard } from "./panel-card";
import { AddButton } from "@/components/ui/add-button";

function AssetCard({
	title,
	empty,
	action,
	children,
}: {
	title: string;
	empty: ReactNode;
	action?: ReactNode;
	children: ReactNode[];
}) {
	return (
		<PanelCard title={title} action={action}>
			<PagedTiles label={title} empty={empty}>
				{children}
			</PagedTiles>
		</PanelCard>
	);
}

function NamedAssetsCard({ kind }: { kind: AssetKind }) {
	const { openCreateNamedAsset } = useAssetEditors();
	const names = useNamesOfKind(kind);
	const { label, plural } = ASSET_KIND_SPECS[kind];
	return (
		<AssetCard
			title={plural}
			empty={
				<EmptyState
					icon={ASSET_KIND_ICONS[kind]}
					title={`No ${plural.toLowerCase()} yet`}
					description={`${plural} you create show up here`}
				/>
			}
			action={
				<AddButton
					label={`Add ${label.toLowerCase()}`}
					onClick={() => openCreateNamedAsset({ kind })}
				/>
			}
		>
			{names.map((name) => (
				<NamedAssetTile key={name} name={name} />
			))}
		</AssetCard>
	);
}

function AddReferenceMenu({ onUpload }: { onUpload: () => void }) {
	const { setActive } = useEditorPanel();
	return (
		<ActionMenu
			align="end"
			items={[
				{
					key: "upload",
					label: "Upload",
					icon: <Upload />,
					onSelect: onUpload,
				},
				{
					key: "generate",
					label: "Generate",
					icon: <StockAlt />,
					onSelect: () => setActive("media"),
				},
			]}
		>
			<AddButton label="Add project reference" />
		</ActionMenu>
	);
}

function ReferencesCard() {
	const { urls, add, remove } = useReferenceImages();
	const { openPicker, uploading, inputElement } = useMediaUpload({
		kinds: ["image"],
		multiple: true,
		onUpload: add,
	});
	return (
		<>
			{inputElement}
			<AssetCard
				title="Project references"
				empty={<NoReferenceImages />}
				action={<AddReferenceMenu onUpload={openPicker} />}
			>
				{[
					...urls.map((url, index) => (
						<ReferenceTile
							key={url}
							url={url}
							index={index}
							onRemove={() => remove(index)}
						/>
					)),
					...uploadingTiles(uploading),
				]}
			</AssetCard>
		</>
	);
}

function ArtStyleCard() {
	const { editAsset } = useAssetEditors();
	const hasStyle = useHasAsset("asset_style");
	return (
		<AssetCard
			title="Art style"
			empty={
				<EmptyState
					icon={Palette}
					title="No art style yet"
					description="The art style you set shows up here"
				/>
			}
			action={
				!hasStyle && (
					<AddButton
						label="Add art style"
						onClick={() => editAsset("asset_style")}
					/>
				)
			}
		>
			{hasStyle ? [<ArtStyleAssetTile key="asset_style" />] : []}
		</AssetCard>
	);
}

export function AssetsPanel() {
	return (
		<>
			<ArtStyleCard />
			{ASSET_KINDS.map((kind) => (
				<NamedAssetsCard key={kind} kind={kind} />
			))}
			<ReferencesCard />
		</>
	);
}
