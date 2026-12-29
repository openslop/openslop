"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/errors";
import type { RenderProgress } from "@/lib/render/render-api";
import { runRender } from "@/lib/render/render-client";
import type { Resolution } from "@/lib/render/resolutions";
import type { RenderLayout } from "@/lib/render/types";
import { toastError } from "@/lib/toast-error";
import { ExportDoneToast, ExportProgressToast } from "./export-toast";

type ExportState = { type: "idle" } | { type: "starting" } | RenderProgress;

const TOAST_ID = "export";
const TOAST_ERROR_ID = "export-error";
const TOAST_OPTIONS = {
	id: TOAST_ID,
	duration: Number.POSITIVE_INFINITY,
	position: "bottom-right" as const,
};

/** The export the popover shows. A toast stands in while the popover is closed. */
export function useExport() {
	const [state, setState] = useState<ExportState>({ type: "idle" });
	const [open, setOpenState] = useState(false);

	// Sonner restores focus when it leaves the toast list, and Radix treats that
	// as a focus-outside that dismisses the popover. Blur first so nothing listens.
	const setOpen = useCallback((next: boolean) => {
		if (next && document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
		setOpenState(next);
	}, []);

	useEffect(() => {
		if (open || state.type === "idle") {
			toast.dismiss(TOAST_ID);
			toast.dismiss(TOAST_ERROR_ID);
			return;
		}
		if (state.type === "error") {
			toast.dismiss(TOAST_ID);
			toastError(state.message, "Export failed", {
				id: TOAST_ERROR_ID,
				position: "bottom-right",
			});
			return;
		}
		toast.dismiss(TOAST_ERROR_ID);
		const view = () => setOpen(true);
		toast.custom(
			(id) =>
				state.type === "done" ? (
					<ExportDoneToast
						url={state.url}
						size={state.size}
						toastId={id}
						onView={view}
					/>
				) : (
					<ExportProgressToast
						progress={state.type === "progress" ? state.progress : 0}
						onView={view}
					/>
				),
			TOAST_OPTIONS,
		);
	}, [state, open, setOpen]);

	useEffect(() => {
		return () => {
			toast.dismiss(TOAST_ID);
			toast.dismiss(TOAST_ERROR_ID);
		};
	}, []);

	const exportVideo = async (layout: RenderLayout, resolution: Resolution) => {
		setState({ type: "starting" });
		try {
			for await (const update of runRender(layout, resolution))
				setState(update);
		} catch (error) {
			setState({ type: "error", message: errorMessage(error) });
		}
	};

	return {
		state,
		exportVideo,
		reset: () => setState({ type: "idle" }),
		open,
		setOpen,
	};
}
