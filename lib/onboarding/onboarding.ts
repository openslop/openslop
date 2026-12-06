import { z } from "zod";
import { KINDS } from "./steps";

export const TEAM_SIZES = ["2–10", "11–50", "50+"] as const;

export const FOUND_US_ON = [
	"YouTube",
	"Reddit",
	"Discord",
	"GitHub",
	"X",
	"A friend",
	"Other",
] as const;

const StudioSchema = z.object({
	name: z.string().optional(),
	teamSize: z.enum(TEAM_SIZES).optional(),
	foundUsOn: z.array(z.enum(FOUND_US_ON)).optional(),
});

export type Studio = z.infer<typeof StudioSchema>;

/** What getting set up asked, kept on the account. Finishing or skipping both set `completedAt`. */
export const OnboardingSchema = z.object({
	completedAt: z.iso.datetime().optional(),
	videoTypes: z.array(z.string()).optional(),
	kind: z.enum(KINDS).optional(),
	studio: StudioSchema.optional(),
});

export type Onboarding = z.infer<typeof OnboardingSchema>;

/** Accounts made before onboarding existed already have projects, so they never see it. */
export const needsOnboarding = (
	onboarding: Onboarding,
	projectCount: number,
): boolean => onboarding.completedAt === undefined && projectCount === 0;
