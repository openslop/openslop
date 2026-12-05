import type { Provider } from "@/lib/connectors/types";

export type ProviderSkill = { providers: readonly Provider[]; content: string };

// Only for a provider that changes how a prompt has to be written; most have none.
export const PROVIDER_SKILLS: readonly ProviderSkill[] = [];

export const providerSkillOf = (
	provider: Provider,
	skills: readonly ProviderSkill[] = PROVIDER_SKILLS,
): string | undefined =>
	skills.find(({ providers }) => providers.includes(provider))?.content;
