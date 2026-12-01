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
import { CreditCard } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Spinner } from "@/components/ui/spinner";
import {
	CheckoutSession,
	MAX_TOP_UP_USD,
	MIN_TOP_UP_USD,
	SUGGESTED_TOP_UPS_USD,
	TopUpRequest,
} from "@/lib/billing/top-up";
import { ApiError, apiJson } from "@/lib/clients/http";
import { settingsQuery } from "@/lib/settings/use-settings";
import { toastError } from "@/lib/toast-error";

const SUGGESTED = SUGGESTED_TOP_UPS_USD.map((usd) => ({
	value: String(usd),
	label: `$${usd}`,
}));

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
	const customId = useId();
	const couponId = useId();
	const errorId = useId();
	const [suggested, setSuggested] = useState(SUGGESTED[1].value);
	const [custom, setCustom] = useState("");
	const [coupon, setCoupon] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [paying, startPaying] = useTransition();

	const amountUsd = Number(custom || suggested);
	const valid = TopUpRequest.shape.amountUsd.safeParse(amountUsd).success;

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
							promotionCode: coupon.trim() || undefined,
							returnPath: `${pathname}?${settingsQuery(params, "models")}`,
						},
					},
				);
				window.location.assign(url);
			} catch (cause) {
				if (cause instanceof ApiError && cause.status === 400)
					setError(cause.message);
				else toastError(cause);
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
					<Label className="text-label">Select amount</Label>
					<SegmentedControl
						ariaLabel="Select amount"
						width="fill"
						value={custom ? "" : suggested}
						options={SUGGESTED}
						onChange={(value) => {
							setSuggested(value);
							setCustom("");
						}}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={customId} className="text-label">
						Or enter custom amount
					</Label>
					<Input
						id={customId}
						name="amount"
						type="number"
						inputMode="numeric"
						autoComplete="off"
						min={MIN_TOP_UP_USD}
						max={MAX_TOP_UP_USD}
						step={1}
						placeholder={`$${MIN_TOP_UP_USD} to $${MAX_TOP_UP_USD}`}
						value={custom}
						onChange={(event) => setCustom(event.target.value)}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={couponId} className="text-label">
						Coupon code
					</Label>
					<Input
						id={couponId}
						name="coupon"
						autoComplete="off"
						spellCheck={false}
						placeholder="Optional"
						value={coupon}
						onChange={(event) => setCoupon(event.target.value)}
						aria-invalid={!!error}
						aria-describedby={error ? errorId : undefined}
					/>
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
					<Button type="submit" variant="generate" disabled={paying || !valid}>
						{paying ? <Spinner /> : <CreditCard />}
						{paying ? "Opening checkout…" : "Continue to payment"}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
