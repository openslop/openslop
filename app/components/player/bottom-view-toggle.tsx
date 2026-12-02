"use client";

import {
	MediaToggle,
	type MediaToggleOption,
} from "@/components/ui/media-toggle";
import { keysOf } from "@/lib/utils";
import { BOTTOM_VIEWS, type BottomView } from "./bottom-views";
import { useBottomView } from "./bottom-view-context";

const OPTIONS: MediaToggleOption<BottomView>[] = keysOf(BOTTOM_VIEWS).map(
	(value) => ({
		value,
		label: BOTTOM_VIEWS[value].label,
		icon: BOTTOM_VIEWS[value].icon,
	}),
);

export function BottomViewToggle() {
	const { view, setView } = useBottomView();
	return (
		<MediaToggle
			ariaLabel="Bottom panel view"
			value={view}
			options={OPTIONS}
			onChange={setView}
		/>
	);
}
