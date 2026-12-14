"use client";

import { useStore } from "zustand";
import { useProjectStoreHandle } from "./project-store-provider";
import type { ProjectContext } from "./store";

export function useProject<T>(selector: (state: ProjectContext) => T): T {
	return useStore(useProjectStoreHandle(), selector);
}
