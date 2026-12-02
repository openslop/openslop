import AuthForm from "../components/auth-form";

export default async function LoginPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const { error } = await searchParams;
	return (
		<AuthForm
			heading="Login"
			subtitle="Welcome back to OpenSlop"
			submitLabel="Send login link"
			shouldCreateUser={false}
			defaultError={
				error
					? "Sign-in didn't finish. Send a new login link or continue with Google."
					: undefined
			}
		/>
	);
}
