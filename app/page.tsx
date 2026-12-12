import { createClient } from "@/lib/supabase/server";
import AuthCard from "./components/auth-card";
import { AuthFooterLink } from "./components/auth-footer-link";
import { LogoImage } from "./components/logo-image";
import AccessCodeInput from "./components/access-code-input";
import ProjectsList from "./components/projects/projects-list";
import { Onboarding } from "./components/onboarding/onboarding";
import { isLocalMode } from "@/lib/local-mode";
import { needsOnboarding } from "@/lib/onboarding/onboarding";
import { listProviderKeys } from "@/lib/api/provider-keys";
import { PROJECT_ROW_COLUMNS, ProjectRowSchema } from "@/lib/project/api";
import { type Brand, logo } from "@/lib/logos";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";

const MODEL_BRANDS: [string, Brand][] = [
	["Cartesia", "cartesia"],
	["Claude", "claude"],
	["ElevenLabs", "elevenlabs"],
	["Gemini", "gemini"],
	["Kling", "kling"],
	["OpenAI", "openai"],
	["Runware", "runware"],
];

export default async function Home() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (user) {
		const account = AccountSchema.parse(user);
		if (needsOnboarding(account.onboarding)) {
			const providerKeys = await listProviderKeys(user.id);
			return (
				<AccountStoreProvider account={{ ...account, providerKeys }}>
					<Onboarding mode={isLocalMode() ? "local" : "hosted"} />
				</AccountStoreProvider>
			);
		}
		const [{ data: projects, error }, providerKeys] = await Promise.all([
			supabase
				.from("projects")
				.select(PROJECT_ROW_COLUMNS)
				.order("updated_at", { ascending: false }),
			listProviderKeys(user.id),
		]);
		if (error) throw error;
		return (
			<AccountStoreProvider account={{ ...account, providerKeys }}>
				<ProjectsList
					initialProjects={ProjectRowSchema.array().parse(projects)}
				/>
			</AccountStoreProvider>
		);
	}

	return (
		<AuthCard
			heading="Welcome to the OpenSlop Beta"
			subtitle="OpenSlop is the open-source AI production studio. Chat your way to finished films, shows, audiobooks, YouTube videos, documentaries, dramas, and more."
			extra={
				<div className="flex w-full items-center justify-center gap-3 rounded-full border border-border bg-secondary px-4 py-2.5 sm:gap-5 sm:px-6 sm:py-3">
					{MODEL_BRANDS.map(([name, brand]) => (
						<LogoImage
							key={name}
							logo={logo(brand)}
							alt={name}
							size={28}
							className="w-7 h-7 sm:w-8 sm:h-8"
						/>
					))}
				</div>
			}
			footer={
				<AuthFooterLink
					prompt="Already have an account?"
					href="/login"
					label="Login"
				/>
			}
		>
			<p className="text-body font-medium text-muted-foreground">
				Have an access code?
			</p>

			<AccessCodeInput />
		</AuthCard>
	);
}
