import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { KeyStatus } from "@/lib/connectors/provider-key";

const status = vi.hoisted(() => ({ current: "valid" as KeyStatus }));
vi.mock("@/app/components/models/use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) =>
		provider === "anthropic" ? { status: status.current } : null,
}));

import { AddProvidersView } from "../add-providers-view";
import { KEY_STATUS } from "../provider-card";

it.each(["valid", "invalid", "unverified"] as const)(
	"says how a stored %s key stands",
	(current) => {
		status.current = current;
		const html = renderToStaticMarkup(
			<TooltipProvider>
				<AddProvidersView onPick={() => {}} />
			</TooltipProvider>,
		);
		const buttons = html.match(/<button.*?<\/button>/g) ?? [];

		expect(
			buttons.filter((button) => button.includes(KEY_STATUS[current].label)),
		).toHaveLength(1);
	},
);
