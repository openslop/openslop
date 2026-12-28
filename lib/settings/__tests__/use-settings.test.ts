// @vitest-environment happy-dom

import { beforeEach, describe, expect, it } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { closeSettings, openSettings } from "../use-settings";

beforeEach(() => {
	window.history.replaceState(null, "", "/projects/p1?view=canvas");
});

describe("openSettings", () => {
	it("opens the funds dialog, keeping the page's own query", () => {
		openSettings("models", HOSTED_PROVIDER);

		expect(window.location.search).toBe(
			`?view=canvas&settings=models&provider=${HOSTED_PROVIDER}`,
		);
	});

	it("closes the funds dialog when only the tab is asked for", () => {
		openSettings("models", HOSTED_PROVIDER);

		openSettings("models");

		expect(window.location.search).toBe("?view=canvas&settings=models");
	});
});

describe("closeSettings", () => {
	it("closes settings and the funds dialog, keeping the page's own query", () => {
		openSettings("models", HOSTED_PROVIDER);

		closeSettings();

		expect(window.location.search).toBe("?view=canvas");
	});
});
