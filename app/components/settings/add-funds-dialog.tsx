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
import { FieldError } from "@/components/ui/field-error";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, CreditCard } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
	CheckoutRedirect,
	MAX_TOP_UP_USD,
	MIN_TOP_UP_USD,
	PromotionCodePreview,
	SUGGESTED_TOP_UPS_USD,
	TopUpAmountUsd,
} from "@/lib/billing/top-up";
import { ApiError, apiJson } from "@/lib/clients/http";
import { settingsQuery } from "@/lib/settings/use-settings";
import { toastError } from "@/lib/toast-error";

type CustomAmount = { kind: "custom"; input: string; touched: boolean };

type Amount = { kind: "suggested"; usd: number } | CustomAmount;

const NO_AMOUNT: CustomAmount = { kind: "custom", input: "", touched: false };

const usdOf = (amount: Amount) =>
	amount.kind === "suggested" ? amount.usd : Number(amount.input);

type PromotionCode =
	| { status: "editing"; code: string }
	| { status: "applied"; code: string; discountLabel: string }
	| { status: "rejected"; code: string; error: string };

const NO_PROMOTION_CODE: PromotionCode = { status: "editing", code: "" };

const dollars = (usd: number) => `$${usd}`;

/** A 400 from a billing route is about the promotion code: the amount is checked before sending. */
const rejection = (cause: unknown) =>
	cause instanceof ApiError && cause.status === 400 ? cause.message : null;

const RANGE = `${dollars(MIN_TOP_UP_USD)} to ${dollars(MAX_TOP_UP_USD)}`;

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
	const customErrorId = useId();
	const promotionCodeId = useId();
	const promotionCodeErrorId = useId();
	const [amount, setAmount] = useState<Amount>(NO_AMOUNT);
	const [promotion, setPromotion] = useState<PromotionCode>(NO_PROMOTION_CODE);
	const [checking, startChecking] = useTransition();
	const [paying, startPaying] = useTransition();

	const amountUsd = usdOf(amount);
	const valid = TopUpAmountUsd.safeParse(amountUsd).success;
	const custom = amount.kind === "custom" ? amount : NO_AMOUNT;
	const customError = custom.touched && custom.input !== "" && !valid;
	const code = promotion.code.trim();

	const reject = (cause: unknown) => {
		const error = rejection(cause);
		if (error)
			setPromotion({ status: "rejected", code: promotion.code, error });
		else toastError(cause);
	};

	const apply = () =>
		startChecking(async () => {
			try {
				const { discountLabel } = await apiJson(
					"/api/billing/promotion-code",
					PromotionCodePreview,
					{ method: "POST", body: { promotionCode: code } },
				);
				setPromotion({
					status: "applied",
					code: promotion.code,
					discountLabel,
				});
			} catch (cause) {
				reject(cause);
			}
		});

	const pay = () =>
		startPaying(async () => {
			try {
				const { url } = await apiJson(
					"/api/billing/checkout",
					CheckoutRedirect,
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
				reject(cause);
			}
		});

	return (
		<DialogContent className="max-w-sm">
			<form
				className="flex flex-col gap-4"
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
					<Label id={amountLabelId} size="sm">
						Select amount
					</Label>
					<div
						role="group"
						aria-labelledby={amountLabelId}
						className="grid grid-cols-3 gap-2"
					>
						{SUGGESTED_TOP_UPS_USD.map((usd) => {
							const selected =
								amount.kind === "suggested" && amount.usd === usd;
							return (
								<Button
									key={usd}
									type="button"
									variant="toggle"
									size="sm"
									aria-pressed={selected}
									onClick={() =>
										setAmount(selected ? NO_AMOUNT : { kind: "suggested", usd })
									}
								>
									{dollars(usd)}
								</Button>
							);
						})}
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={customId} size="sm">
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
						placeholder={RANGE}
						value={custom.input}
						onChange={(event) =>
							setAmount({ ...custom, input: event.target.value })
						}
						onBlur={() => {
							if (amount.kind === "custom")
								setAmount({ ...amount, touched: true });
						}}
						aria-invalid={customError}
						aria-describedby={customError ? customErrorId : undefined}
					/>
					{customError && (
						<FieldError id={customErrorId}>
							Enter a whole amount from {RANGE}.
						</FieldError>
					)}
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={promotionCodeId} size="sm">
						Coupon code
					</Label>
					<div className="flex gap-2">
						<Input
							id={promotionCodeId}
							size="sm"
							name="promotionCode"
							autoComplete="off"
							spellCheck={false}
							placeholder="Optional"
							value={promotion.code}
							onChange={(event) =>
								setPromotion({ status: "editing", code: event.target.value })
							}
							aria-invalid={promotion.status === "rejected"}
							aria-describedby={
								promotion.status === "rejected"
									? promotionCodeErrorId
									: undefined
							}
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
					{promotion.status === "applied" && (
						<Badge role="status">
							<CheckCircle />
							{promotion.discountLabel}
						</Badge>
					)}
					{promotion.status === "rejected" && (
						<FieldError id={promotionCodeErrorId}>{promotion.error}</FieldError>
					)}
				</div>

				<DialogFooter>
					<Button
						type="submit"
						variant="generate"
						size="sm"
						className="w-full"
						disabled={paying || !valid}
					>
						{paying ? (
							<>
								<Spinner />
								Opening checkout…
							</>
						) : (
							<>
								<CreditCard />
								Continue to payment
							</>
						)}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
