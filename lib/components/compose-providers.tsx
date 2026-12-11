"use client";

import type { ComponentType, ReactNode } from "react";

type ProviderComponent = ComponentType<{ children: ReactNode }>;

/** Nests context providers into one component, outermost first, so a provider stack reads as a list. */
export function composeProviders(
	...providers: ProviderComponent[]
): ProviderComponent {
	return function ComposedProviders({ children }: { children: ReactNode }) {
		return providers.reduceRight<ReactNode>(
			(tree, Provider) => <Provider>{tree}</Provider>,
			children,
		);
	};
}
