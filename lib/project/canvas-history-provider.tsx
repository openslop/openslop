"use client";

import { createStoreContext } from "@/lib/store/create-store-context";
import type { CanvasHistory, CanvasHistoryState } from "./canvas-history";

const [CanvasHistoryProvider, useCanvasHistory, useCanvasHistorySelector] =
	createStoreContext<CanvasHistory>("CanvasHistoryProvider");
export { CanvasHistoryProvider, useCanvasHistory };

export const useCanvasHistoryState = (): CanvasHistoryState =>
	useCanvasHistorySelector((history) => history.getState());
