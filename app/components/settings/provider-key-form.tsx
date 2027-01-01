"use client";

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ExternalLink, Key } from "@/components/ui/icon";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	PROVIDER_CATALOG,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import { MIN_KEY_LENGTH } from "@/lib/connectors/provider-key";
import { toastError } from "@/lib/toast-error";
import { useAccount } from "@/lib/user/use-account";

export function ProviderKeyForm({
	provider,
	onSaved,
	onCancel,
}: {
	provider: BYOKProvider;
	onSaved: () => void;
	/** Absent where the key is asked for and there is nothing to go back to. */
	onCancel?: () => void;
}) {
	const meta = PROVIDER_CATALOG[provider];
	const saveKey = useAccount((state) => state.saveKey);
	const fieldId = useId();
	const hintId = useId();
	const errorId = useId();
	const [apiKey, setApiKey] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [saving, startSaving] = useTransition();

	const save = () =>
		startSaving(async () => {
			try {
				const result = await saveKey(provider, apiKey.trim());
				setApiKey("");
				// A rejected key is not stored; the reason is worth staying to read.
				setError(result.ok ? null : result.error);
				if (result.ok) onSaved();
			} catch (cause) {
				toastError(cause);
			}
		});

	return (
		<form
			className="flex flex-col gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				save();
			}}
		>
			<Label htmlFor={fieldId} size="sm">
				{meta.name} API key
			</Label>
			<Input
				id={fieldId}
				name="apiKey"
				size="sm"
				type="password"
				autoComplete="off"
				spellCheck={false}
				value={apiKey}
				onChange={(event) => {
					setApiKey(event.target.value);
					setError(null);
				}}
				placeholder={meta.keyFormat ?? "Paste in your API key here"}
				aria-invalid={!!error}
				aria-describedby={
					[meta.keyHint && hintId, error && errorId]
						.filter(Boolean)
						.join(" ") || undefined
				}
			/>
			{meta.keyHint && (
				<p id={hintId} className="text-label-xs text-muted-foreground">
					{meta.keyHint}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-2">
				<Button
					type="submit"
					size="sm"
					disabled={saving || apiKey.trim().length < MIN_KEY_LENGTH}
				>
					<Key />
					Save and validate
				</Button>
				{onCancel && (
					<Button type="button" size="sm" variant="ghost" onClick={onCancel}>
						Cancel
					</Button>
				)}
				<Button
					asChild
					size="sm"
					variant="link"
					className="ml-auto font-semibold text-foreground underline"
				>
					<a href={meta.keysUrl} target="_blank" rel="noreferrer">
						Get a key
						<ExternalLink />
					</a>
				</Button>
			</div>
			{error && <FieldError id={errorId}>{error}</FieldError>}
		</form>
	);
}
