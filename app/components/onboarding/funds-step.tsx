import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/ui/icon";
import { useBalance } from "@/lib/user/use-balance";
import {
	ADD_FUNDS_DESCRIPTION,
	AddFundsForm,
} from "../settings/add-funds-dialog";
import { UsdAmount } from "../usd-amount";
import { FloatingCard } from "./answer-card";
import { StepFrame, type StepNav } from "./step-frame";

export function FundsStep({
	nav,
	returnPath,
	onLater,
}: {
	nav: StepNav;
	/** Finishes setting up, then says where checkout should come back to. */
	returnPath: () => Promise<string>;
	onLater: () => void;
}) {
	return (
		<StepFrame
			nav={nav}
			title="Add funds"
			subtitle={ADD_FUNDS_DESCRIPTION}
			panel={<BalanceCard />}
			footer={
				<Button variant="panel" size="sm" onClick={onLater}>
					Later
					<ArrowRight />
				</Button>
			}
		>
			<AddFundsForm returnPath={returnPath} />
		</StepFrame>
	);
}

function BalanceCard() {
	const usd = useBalance();
	return (
		<FloatingCard className="w-full max-w-75 flex-col gap-3 p-4">
			<p className="text-label text-muted-foreground">Your balance</p>
			<div className="text-heading-lg font-medium text-foreground">
				<UsdAmount usd={usd} />
			</div>
			<dl className="grid grid-cols-[4rem_minmax(0,1fr)] gap-y-2 text-label">
				<dt className="text-muted-foreground">Expires</dt>
				<dd className="font-medium text-foreground">Never</dd>
				<dt className="text-muted-foreground">Billing</dt>
				<dd className="font-medium text-foreground">No subscription</dd>
			</dl>
		</FloatingCard>
	);
}
