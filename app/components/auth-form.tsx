"use client";

import { useState, useTransition } from "react";
import { sendMagicLink, signInWithGoogle } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { logo } from "@/lib/logos";
import AuthCard from "./auth-card";
import EmailSentCard from "./email-sent-card";
import { LogoImage } from "./logo-image";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

interface AuthFormProps {
	heading: string;
	subtitle: string;
	submitLabel: string;
	sentKind?: string;
	shouldCreateUser?: boolean;
	otpData?: Record<string, unknown>;
	defaultError?: string;
	footer?: React.ReactNode;
	children?: React.ReactNode;
}

function OrDivider() {
	return (
		<div className="flex w-full items-center gap-3">
			<Separator className="flex-1" />
			<span className="text-label text-muted-foreground">OR</span>
			<Separator className="flex-1" />
		</div>
	);
}

function GoogleOAuthButton({ onClick }: { onClick: () => void }) {
	return (
		<Button
			type="button"
			variant="outline"
			size="cta"
			onClick={onClick}
			className="w-full gap-2.5"
		>
			<LogoImage logo={logo("google")} alt="" size={16} />
			Continue with Google
		</Button>
	);
}

export default function AuthForm({
	heading,
	subtitle,
	submitLabel,
	sentKind = "login",
	shouldCreateUser,
	otpData,
	defaultError = "",
	footer,
	children,
}: AuthFormProps) {
	const [email, setEmail] = useState("");
	const [sent, setSent] = useState(false);
	const [error, setError] = useState(defaultError);
	const [sending, startSending] = useTransition();

	const handleMagicLink = (e?: React.FormEvent) => {
		e?.preventDefault();
		setError("");
		startSending(async () => {
			try {
				await sendMagicLink({ email, shouldCreateUser, data: otpData });
				setSent(true);
			} catch (cause) {
				setError(errorMessage(cause));
			}
		});
	};

	const handleGoogle = async () => {
		setError("");
		try {
			await signInWithGoogle();
		} catch (cause) {
			setError(errorMessage(cause));
		}
	};

	if (sent) {
		return (
			<EmailSentCard
				subtitle={`We sent a ${sentKind} link to ${email}`}
				resendLabel={`Send another ${sentKind} link`}
				loading={sending}
				error={error}
				onResend={() => handleMagicLink()}
				onEditEmail={() => setSent(false)}
			/>
		);
	}

	return (
		<AuthCard heading={heading} subtitle={subtitle} footer={footer}>
			<form onSubmit={handleMagicLink} className="flex w-full flex-col gap-3">
				{children}
				<Input
					type="email"
					name="email"
					autoComplete="email"
					aria-label="Email"
					placeholder="Email"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					size="cta"
					required
				/>
				<Button
					type="submit"
					variant="accent"
					size="cta"
					disabled={sending}
					className="mt-1 w-full"
				>
					{sending ? "Sending…" : submitLabel}
				</Button>
			</form>

			{error && <FieldError size="cta">{error}</FieldError>}

			<OrDivider />
			<GoogleOAuthButton onClick={handleGoogle} />
		</AuthCard>
	);
}
