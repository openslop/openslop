"use client";

import {
	useEffect,
	useRef,
	useState,
	useTransition,
	type ReactNode,
} from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
	AlertCircle,
	AlertCircleFilled,
	CheckCircle,
	CreditCard,
	Hourglass,
	Pencil,
	Plus,
	RefreshCw,
	Trash2,
} from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { Tile } from "@/components/ui/tile";
import { ProviderIcon } from "@/app/components/models/provider-icon";
import { useProviderKeyLookup } from "@/app/components/models/use-provider-keys";
import {
	HOSTED_PROVIDER,
	PROVIDER_CATALOG,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import type { KeyStatus } from "@/lib/connectors/provider-key";
import type { Provider } from "@/lib/connectors/types";
import { scrollIntoContainer } from "@/lib/components/scroll-into-container";
import { formatDate } from "@/lib/format";
import { isLocalMode } from "@/lib/local-mode";
import { cn } from "@/lib/utils";
import { toastError } from "@/lib/toast-error";
import { useSettings } from "@/lib/settings/use-settings";
import { useAccount } from "@/lib/user/use-account";
import { balanceLevel } from "@/lib/user/balance";
import { useBalance } from "@/lib/user/use-balance";
import { UsdAmount } from "../usd-amount";
import { AddFundsDialog } from "./add-funds-dialog";
import { ProviderKeyForm } from "./provider-key-form";

const KEY_STATUS = {
	valid: { variant: "default", Icon: CheckCircle, label: "Connected" },
	invalid: { variant: "tertiary", Icon: AlertCircle, label: "Not working" },
	unverified: { variant: "caution", Icon: Hourglass, label: "Unverified" },
} as const;

function KeyStatusBadge({ status }: { status: KeyStatus }) {
	const { variant, Icon, label } = KEY_STATUS[status];
	return (
		<Badge variant={variant}>
			<Icon />
			{label}
		</Badge>
	);
}

const BALANCE_LEVEL = {
	ok: { variant: "muted", Icon: CreditCard, label: "Balance" },
	low: { variant: "indicator", Icon: AlertCircleFilled, label: "Low balance" },
	empty: {
		variant: "indicator",
		Icon: AlertCircleFilled,
		label: "No balance left",
	},
} as const;

function BalanceBadge() {
	const usd = useBalance();
	const { variant, Icon, label } =
		BALANCE_LEVEL[usd === undefined ? "ok" : balanceLevel(usd)];
	return (
		<Badge variant={variant} className="ml-auto">
			<Icon />
			<span className="sr-only">{label}:</span>
			<UsdAmount usd={usd} />
		</Badge>
	);
}

function ProviderHeading({
	provider,
	children,
}: {
	provider: Provider;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center gap-2.5">
			<ProviderIcon provider={provider} size={20} />
			<p className="min-w-0 truncate text-label font-medium text-foreground">
				{PROVIDER_CATALOG[provider].name}
			</p>
			{children}
		</div>
	);
}

export function HostedProviderCard() {
	return (
		<Tile>
			<ProviderHeading provider={HOSTED_PROVIDER}>
				<KeyStatusBadge status="valid" />
				<BalanceBadge />
				{!isLocalMode() && <AddFunds />}
			</ProviderHeading>
		</Tile>
	);
}

/** The URL holds the dialog, so the out-of-balance toast opens it the same way the button does. */
function AddFunds() {
	const settings = useSettings();
	return (
		<>
			<Button
				size="sm"
				variant="generate"
				onClick={() => settings.open("models", HOSTED_PROVIDER)}
			>
				<Plus />
				Add funds
			</Button>
			<AddFundsDialog
				open={settings.provider === HOSTED_PROVIDER}
				onOpenChange={(open) => {
					if (!open) settings.open("models");
				}}
			/>
		</>
	);
}

export function ProviderCard({
	provider,
	selected = false,
	required = false,
	onDismissed,
}: {
	provider: BYOKProvider;
	selected?: boolean;
	/** Asked for, so it stays until a key is saved rather than being cancelled away. */
	required?: boolean;
	/** The link that opened this row is spent: saved, cancelled, or key removed. */
	onDismissed?: () => void;
}) {
	const meta = PROVIDER_CATALOG[provider];
	const key = useProviderKeyLookup()(provider);
	const testKey = useAccount((state) => state.testKey);
	const removeKey = useAccount((state) => state.removeKey);

	const [editing, setEditing] = useState(selected || !key);
	const [removing, setRemoving] = useState<BYOKProvider>();
	const [testing, startTesting] = useTransition();
	const card = useRef<HTMLDivElement>(null);

	const done = () => {
		setEditing(false);
		onDismissed?.();
	};

	const test = () =>
		startTesting(async () => {
			await testKey(provider).catch(toastError);
		});

	// A link that names a provider has to land on it, not at the top of a list
	// it happens to be in.
	useEffect(() => {
		if (selected && card.current) scrollIntoContainer(card.current, "center");
	}, [selected]);

	if (!key && !editing && !required) return null;

	return (
		<Tile ref={card} className={cn("gap-2", selected && "ring-1 ring-accent")}>
			<ProviderHeading provider={provider}>
				{key && (
					<>
						<KeyStatusBadge status={key.status} />
						<p className="ml-auto text-label-xs text-muted-foreground">
							{`••••${key.last4} · added ${formatDate(key.createdAt)}`}
						</p>
					</>
				)}
			</ProviderHeading>

			{editing || !key ? (
				<ProviderKeyForm
					provider={provider}
					onSaved={done}
					onCancel={required && !key ? undefined : done}
				/>
			) : (
				<div className="flex flex-wrap items-center gap-2">
					<Button
						size="sm"
						variant="generate"
						disabled={testing}
						onClick={test}
					>
						{testing ? <Spinner /> : <RefreshCw />}
						{testing ? "Testing…" : "Test"}
					</Button>
					<Button size="sm" variant="generate" onClick={() => setEditing(true)}>
						<Pencil />
						Replace key
					</Button>
					<Button
						size="sm"
						variant="destructive"
						className="ml-auto"
						onClick={() => setRemoving(provider)}
					>
						<Trash2 />
						Delete key
					</Button>
				</div>
			)}

			<ConfirmDeleteDialog
				target={removing}
				onClose={() => setRemoving(undefined)}
				title={() => `Delete your ${meta.name} key?`}
				description={`Models served by ${meta.name} stop being available until you add a new key.`}
				actionLabel="Delete key"
				onConfirm={(target) =>
					void removeKey(target)
						.then(() => onDismissed?.())
						.catch(toastError)
				}
			/>
		</Tile>
	);
}
