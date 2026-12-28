"use client";

import isEqual from "lodash/isEqual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Minus, Plus, RotateCcw } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-title";
import {
	Stepper,
	StepperButton,
	StepperScrubValue,
} from "@/components/ui/stepper";
import {
	CONNECTOR_PRESENTATION,
	LISTED_CONNECTOR_TYPES,
} from "@/lib/connectors/presentation";
import type { AssetConnectorType } from "@/lib/connectors/types";
import {
	CONCURRENCY_RANGE,
	DEFAULT_CONCURRENCY_LIMITS,
	withDefaultLimits,
} from "@/lib/generation/concurrency";
import { toastError } from "@/lib/toast-error";
import { useAccount } from "@/lib/user/use-account";
import { SettingsList, SettingsRow, SettingsSection } from "./settings-section";

/** Text writes the script and never waits in the generation queue. */
const QUEUED_TYPES = LISTED_CONNECTOR_TYPES.filter(
	(type): type is AssetConnectorType => type !== "text",
);

export function ConcurrencyTab() {
	const changed = useAccount((state) => state.concurrencyLimits);
	const setLimits = useAccount((state) => state.setConcurrencyLimits);
	const stepLimit = useAccount((state) => state.stepConcurrencyLimit);
	const resetLimits = useAccount((state) => state.resetConcurrencyLimits);
	const limits = withDefaultLimits(changed);
	const save = (type: AssetConnectorType, limit: number) =>
		void setLimits({ [type]: limit }).catch(toastError);
	const step = (type: AssetConnectorType, by: number) =>
		void stepLimit(type, by).catch(toastError);

	return (
		<div className="flex flex-col gap-6">
			<SectionTitle>Concurrency</SectionTitle>

			<SettingsSection
				title="Generating at once"
				action={
					<Button
						size="sm"
						variant="secondary"
						onClick={() => void resetLimits().catch(toastError)}
						disabled={isEqual(limits, DEFAULT_CONCURRENCY_LIMITS)}
					>
						<RotateCcw />
						Reset to defaults
					</Button>
				}
			>
				<p className="text-label text-muted-foreground">
					How many elements of each type generate at once in an open project.
					Raise a limit if your provider plan allows more, or lower it to stay
					under your rate limits.
				</p>
				<SettingsList>
					{QUEUED_TYPES.map((type) => {
						const { label, Icon } = CONNECTOR_PRESENTATION[type];
						const limit = limits[type];
						return (
							<SettingsRow
								key={type}
								label={
									<>
										<Badge size="icon">
											<Icon />
										</Badge>
										{label}
									</>
								}
							>
								<Stepper aria-label={`${label} at once`}>
									<StepperButton
										label={`Lower the ${label.toLowerCase()} limit`}
										onClick={() => step(type, -1)}
										disabled={limit <= CONCURRENCY_RANGE.min}
									>
										<Minus />
									</StepperButton>
									<StepperScrubValue
										label={`${label} at once, drag to change, double-click to reset`}
										value={limit}
										suffix=""
										{...CONCURRENCY_RANGE}
										step={1}
										resetValue={DEFAULT_CONCURRENCY_LIMITS[type]}
										disabled={false}
										onCommit={(next) => save(type, next)}
									/>
									<StepperButton
										label={`Raise the ${label.toLowerCase()} limit`}
										onClick={() => step(type, 1)}
										disabled={limit >= CONCURRENCY_RANGE.max}
									>
										<Plus />
									</StepperButton>
								</Stepper>
							</SettingsRow>
						);
					})}
				</SettingsList>
			</SettingsSection>
		</div>
	);
}
