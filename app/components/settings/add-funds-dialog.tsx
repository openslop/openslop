"use client";

import { useId, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	MountedDialog,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, CreditCard } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
	AppliedCoupon,
	CheckoutSession,
	MAX_TOP_UP_USD,
	MIN_TOP_UP_USD,
	SUGGESTED_TOP_UPS_USD,
	TopUpRequest,
} from "@/lib/billing/top-up";
import { ApiError, apiJson } from "@/lib/clients/http";
import { settingsQuery } from "@/lib/settings/use-settings";
import { toastError } from "@/lib/toast-error";

export function AddFundsDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<MountedDialog open={open} onOpenChange={onOpenChange}>
			<AddFundsForm />
		</MountedDialog>
	);
}

function AddFundsForm() {
	const pathname = usePathname();
	const params = useSearchParams();
	const amountLabelId = useId();
	const customId = useId();
	const couponId = useId();
	const errorId = useId();
	const customErrorId = useId();
	const [suggested, setSuggested] = useState<number | null>(null);
	const [custom, setCustom] = useState("");
	const [customTouched, setCustomTouched] = useState(false);
	const [coupon, setCoupon] = useState("");
	const [applied, setApplied] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [checking, startChecking] = useTransition();
	const [paying, startPaying] = useTransition();

	const amountUsd = suggested ?? Number(custom);
	const valid = TopUpRequest.shape.amountUsd.safeParse(amountUsd).success;
	const customError = customTouched && custom !== "" && !valid;
	const code = coupon.trim();

	const showError = (cause: unknown) =>
		cause instanceof ApiError && cause.status === 400
			? setError(cause.message)
			: toastError(cause);

	const apply = () =>
		startChecking(async () => {
			try {
				const { label } = await apiJson("/api/billing/coupon", AppliedCoupon, {
					method: "POST",
					body: { code },
				});
				setApplied(label);
			} catch (cause) {
				showError(cause);
			}
		});

	const pay = () =>
		startPaying(async () => {
			try {
				const { url } = await apiJson(
					"/api/billing/checkout",
					CheckoutSession,
					{
						method: "POST",
						body: {
							amountUsd,
							promotionCode: code || undefined,
							returnPath: `${pathname}?${settingsQuery(params, "models")}`,
						},
					},
				);
				window.location.assign(url);
			} catch (cause) {
				showError(cause);
			}
		});

	return (
		<DialogContent className="max-w-sm">
			<form
				className="flex flex-col gap-4"
				onChange={() => setError(null)}
				onSubmit={(event) => {
					event.preventDefault();
					pay();
				}}
			>
				<DialogHeader>
					<DialogTitle>Add funds</DialogTitle>
					<DialogDescription>
						Top up your balance for OpenSlop models. Funds never expire.
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-col gap-2">
					<Label id={amountLabelId} className="text-label">
						Select amount
					</Label>
					<div
						role="group"
						aria-labelledby={amountLabelId}
						className="grid grid-cols-3 gap-2"
					>
						{SUGGESTED_TOP_UPS_USD.map((usd) => (
							<Button
								key={usd}
								type="button"
								variant="toggle"
								size="sm"
								aria-pressed={suggested === usd}
								onClick={() => {
									setSuggested(suggested === usd ? null : usd);
									setCustom("");
								}}
							>
								{`$${usd}`}
							</Button>
						))}
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={customId} className="text-label">
						Or enter custom amount
					</Label>
					<Input
						id={customId}
						size="sm"
						name="amount"
						type="number"
						inputMode="numeric"
						autoComplete="off"
						min={MIN_TOP_UP_USD}
						max={MAX_TOP_UP_USD}
						step={1}
						placeholder={`$${MIN_TOP_UP_USD} to $${MAX_TOP_UP_USD}`}
						value={custom}
						onChange={(event) => {
							setCustom(event.target.value);
							setSuggested(null);
						}}
						onBlur={() => setCustomTouched(true)}
						aria-invalid={customError}
						aria-describedby={customError ? customErrorId : undefined}
					/>
					{customError && (
						<p
							id={customErrorId}
							role="alert"
							className="text-label-xs text-destructive"
						>
							{`Enter a whole amount from $${MIN_TOP_UP_USD} to $${MAX_TOP_UP_USD}.`}
						</p>
					)}
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={couponId} className="text-label">
						Coupon code
					</Label>
					<div className="flex gap-2">
						<Input
							id={couponId}
							size="sm"
							name="coupon"
							autoComplete="off"
							spellCheck={false}
							placeholder="Optional"
							value={coupon}
							onChange={(event) => {
								setCoupon(event.target.value);
								setApplied(null);
							}}
							aria-invalid={!!error}
							aria-describedby={error ? errorId : undefined}
						/>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							disabled={!code || checking}
							onClick={apply}
						>
							{checking && <Spinner />}
							Apply
						</Button>
					</div>
					{applied && (
						<Badge role="status">
							<CheckCircle />
							{applied}
						</Badge>
					)}
				</div>

				{error && (
					<p
						id={errorId}
						role="alert"
						className="text-label-xs text-destructive"
					>
						{error}
					</p>
				)}

				<DialogFooter>
					<Button
						type="submit"
						variant="generate"
						size="sm"
						className="w-full"
						disabled={paying || !valid}
					>
						{paying ? <Spinner /> : <CreditCard />}
						{paying ? "Opening checkout…" : "Continue to payment"}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
