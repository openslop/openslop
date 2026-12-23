"use client";

import { useClientValue } from "./use-client-value";

export const useIsMac = () =>
	useClientValue(() => /Mac OS X/.test(navigator.userAgent), false);
