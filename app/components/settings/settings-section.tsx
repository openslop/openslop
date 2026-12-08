import type { ReactNode } from "react";

export function SettingsSection({
	title,
	action,
	children,
}: {
	title: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
				<h4 className="text-label font-semibold text-muted-foreground">
					{title}
				</h4>
				{action}
			</div>
			{children}
		</section>
	);
}

export function SettingsList({ children }: { children: ReactNode }) {
	return (
		<div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
			{children}
		</div>
	);
}

export function SettingsRow({
	label,
	children,
}: {
	label: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2">
			<div className="flex min-w-0 items-center gap-2 text-label font-book text-foreground">
				{label}
			</div>
			<div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
				{children}
			</div>
		</div>
	);
}
