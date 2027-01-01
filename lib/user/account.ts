import { z } from "zod";
import { connectorModelsSchema } from "@/lib/connectors/models";
import { concurrencyLimitsSchema } from "@/lib/generation/concurrency";
import { OnboardingSchema } from "@/lib/onboarding/onboarding";

export const AccountSchema = z
	.object({
		id: z.string(),
		email: z.string(),
		user_metadata: z.object({
			full_name: z.string().optional(),
			avatar_url: z.string().optional(),
			/** The model each connector type falls back to across every project, ignored if it is not a model map. */
			models: connectorModelsSchema.catch({}),
			/** How many elements of each type generate at once, where the user changed it, ignored if any limit is invalid. */
			concurrencyLimits: concurrencyLimitsSchema.catch({}),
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
		concurrencyLimits: user_metadata.concurrencyLimits,
		onboarding: user_metadata.onboarding,
	}));

export type Account = z.infer<typeof AccountSchema>;

export type User = Account["user"];
