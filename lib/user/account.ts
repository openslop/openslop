import { z } from "zod";
import { connectorModelsSchema } from "@/lib/connectors/models";
import { OnboardingSchema } from "@/lib/onboarding/onboarding";

export const AccountSchema = z
	.object({
		id: z.string(),
		email: z.string(),
		user_metadata: z.object({
			full_name: z.string().optional().catch(undefined),
			avatar_url: z.string().optional().catch(undefined),
			/** The model each connector type falls back to across every project, ignored if it is not a model map. */
			models: connectorModelsSchema.catch({}),
			onboarding: OnboardingSchema.catch({}),
		}),
	})
	.transform(({ id, email, user_metadata }) => ({
		user: {
			id,
			email,
			name: user_metadata.full_name ?? email.split("@")[0],
			avatarUrl: user_metadata.avatar_url,
		},
		models: user_metadata.models,
		onboarding: user_metadata.onboarding,
	}));

export type Account = z.infer<typeof AccountSchema>;

export type User = Account["user"];
