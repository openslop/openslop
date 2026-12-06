import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Package, User } from "@/components/ui/icon";
import { onOptionChange } from "@/components/ui/option-change";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import type { Kind } from "@/lib/onboarding/steps";
import { useUser } from "@/lib/user/user-provider";
import { UserAvatar } from "../user-avatar";
import { StepFrame, type StepNav } from "./step-frame";

const KINDS: { value: Kind; title: string; subtitle: string }[] = [
	{ value: "solo", title: "Just me", subtitle: "Your own space" },
	{ value: "team", title: "My team", subtitle: "Make videos together" },
	{
		value: "clients",
		title: "My clients",
		subtitle: "Videos for brands you serve",
	},
];

export function WhoStep({
	nav,
	kind,
	onChange,
}: {
	nav: StepNav;
	kind?: Kind;
	onChange: (kind: Kind) => void;
}) {
	return (
		<StepFrame
			nav={nav}
			title="Who are you making with?"
			subtitle="Just you? We'll keep setup short."
			canContinue={kind !== undefined}
		>
			<RadioGroup
				aria-label="Who are you making with?"
				value={kind ?? ""}
				onValueChange={onOptionChange(KINDS, onChange)}
				className="grid-cols-1 sm:grid-cols-3"
			>
				{KINDS.map(({ value, title, subtitle }) => (
					<RadioCard key={value} value={value}>
						<KindAvatars kind={value} />
						<span className="flex flex-col gap-0.5">
							<span className="text-label font-medium text-foreground">
								{title}
							</span>
							<span className="text-label-xs text-muted-foreground">
								{subtitle}
							</span>
						</span>
					</RadioCard>
				))}
			</RadioGroup>
		</StepFrame>
	);
}

function Placeholder({ square, icon }: { square?: boolean; icon: ReactNode }) {
	return (
		<Avatar className={square ? "rounded-md" : undefined}>
			<AvatarFallback className={square ? "rounded-md" : undefined}>
				{icon}
			</AvatarFallback>
		</Avatar>
	);
}

function KindAvatars({ kind }: { kind: Kind }) {
	const user = useUser();
	return (
		<AvatarGroup className="*:data-[slot=avatar]:ring-element-card">
			<UserAvatar user={user} />
			{kind === "team" && (
				<>
					<Placeholder icon={<User />} />
					<Placeholder icon={<User />} />
				</>
			)}
			{kind === "clients" && (
				<>
					<Placeholder square icon={<Package />} />
					<Placeholder square icon={<Package />} />
				</>
			)}
		</AvatarGroup>
	);
}
