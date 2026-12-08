import xor from "lodash/xor";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
	LogoDiscord,
	LogoGithub,
	LogoReddit,
	LogoX,
	LogoYoutube,
	type IconComponent,
} from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	FOUND_US_ON,
	TEAM_SIZES,
	type Studio,
} from "@/lib/onboarding/onboarding";
import { StepFrame, type StepNav } from "./step-frame";

const FOUND_US_ICONS: Partial<
	Record<(typeof FOUND_US_ON)[number], IconComponent>
> = {
	YouTube: LogoYoutube,
	Reddit: LogoReddit,
	Discord: LogoDiscord,
	GitHub: LogoGithub,
	X: LogoX,
};

export function StudioStep({
	nav,
	studio,
	onChange,
}: {
	nav: StepNav;
	studio: Studio;
	onChange: (studio: Studio) => void;
}) {
	const nameId = useId();
	const sizeId = useId();
	const foundId = useId();

	return (
		<StepFrame
			nav={nav}
			title="Your studio"
			subtitle="So we can configure your workspace for your team."
		>
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor={nameId} size="sm">
						Studio name
					</Label>
					<Input
						id={nameId}
						name="studio"
						autoComplete="organization"
						placeholder="Northlight Films"
						value={studio.name ?? ""}
						onChange={(event) =>
							onChange({ ...studio, name: event.target.value })
						}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<Label id={sizeId} size="sm">
						Team size
					</Label>
					<div role="group" aria-labelledby={sizeId} className="flex gap-1.5">
						{TEAM_SIZES.map((size) => (
							<Button
								key={size}
								variant="toggle"
								size="sm"
								aria-pressed={studio.teamSize === size}
								onClick={() =>
									onChange({
										...studio,
										teamSize: studio.teamSize === size ? undefined : size,
									})
								}
							>
								{size}
							</Button>
						))}
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label id={foundId} size="sm">
						Found us on
					</Label>
					<div
						role="group"
						aria-labelledby={foundId}
						className="flex flex-wrap gap-1.5"
					>
						{FOUND_US_ON.map((place) => {
							const Icon = FOUND_US_ICONS[place];
							return (
								<Button
									key={place}
									variant="toggle"
									size="sm"
									aria-pressed={studio.foundUsOn?.includes(place) ?? false}
									onClick={() =>
										onChange({
											...studio,
											foundUsOn: xor(studio.foundUsOn, [place]),
										})
									}
								>
									{Icon && <Icon />}
									{place}
								</Button>
							);
						})}
					</div>
				</div>
			</div>
		</StepFrame>
	);
}
