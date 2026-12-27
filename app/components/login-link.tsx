import Link from "next/link";

export function LoginLink() {
	return (
		<>
			Already have an account?{" "}
			<Link
				href="/login"
				className="text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
			>
				Login
			</Link>
		</>
	);
}
