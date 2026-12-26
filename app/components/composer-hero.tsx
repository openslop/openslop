"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RobotFill } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { useOpenWorkspace } from "./canvas/workspace-context";
import { useLeaveLink } from "./leave-confirm-provider";
import { useTemplate } from "@/lib/templates/use-template";
import { useSloppy } from "./sloppy/sloppy-provider";
import ComposerCopilot from "./copilot/composer-copilot";
import TemplateGallery from "./template-gallery";
import { greetingFor } from "./greetings";
import { useProjectId } from "@/lib/project/project-provider";
import { useClientValue } from "@/lib/components/use-client-value";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { isLocalMode } from "@/lib/local-mode";
import { createClient } from "@/lib/supabase/client";
import { toastError } from "@/lib/toast-error";
import { balanceLevel, readBalanceUsd } from "@/lib/user/balance";
import { cn } from "@/lib/utils";
import { AddFundsDialog } from "./settings/add-funds-dialog";

const localHour = () => new Date().getHours();

function BackToMySlopLink() {
	const leaveLink = useLeaveLink();
	return (
		<Button variant="panel" size="sm" asChild className="mb-4 self-start">
			<Link {...leaveLink("/")}>
				<ArrowLeft />
				Back to My Slop
			</Link>
		</Button>
	);
}

export default function ComposerHero() {
	const openWorkspace = useOpenWorkspace();
	const { applyTemplate } = useTemplate();
	const { send } = useSloppy();
	const [value, setValue] = useState("");
	const hour = useClientValue<number | undefined>(localHour, undefined);
	const projectId = useProjectId();
	const [addingFunds, setAddingFunds] = useState(false);
	const submittingRef = useRef(false);
	const textModel = useDefaultModels().text;

	// Sloppy writes on the hosted text model, which an empty balance cannot pay for.
	const outOfHostedFunds = async () =>
		!isLocalMode() &&
		textModel.provider === HOSTED_PROVIDER &&
		balanceLevel(await readBalanceUsd(createClient())) === "empty";

	return (
		<div className="flex w-full max-w-4xl flex-col items-center px-4">
			<BackToMySlopLink />
			<h1
				className={cn(
					"mb-6 text-center font-serif text-hero text-balance text-foreground",
					hour === undefined && "invisible",
				)}
			>
				<RobotFill size="1em" className="mr-[0.2em] align-[-0.15em]" />
				{hour !== undefined && greetingFor(projectId, hour)}
			</h1>

			<ComposerCopilot
				value={value}
				onValueChange={setValue}
				onSubmit={(brief) => {
					if (submittingRef.current) return;
					submittingRef.current = true;
					void outOfHostedFunds()
						.then((empty) => {
							if (empty) return setAddingFunds(true);
							openWorkspace();
							send(brief);
							setValue("");
						})
						.catch(toastError)
						.finally(() => {
							submittingRef.current = false;
						});
				}}
			/>

			<Button
				variant="panel"
				size="sm"
				className="relative mt-3"
				onClick={openWorkspace}
			>
				Skip to a blank canvas
			</Button>

			<AddFundsDialog
				open={addingFunds}
				onOpenChange={setAddingFunds}
				returnPath={() => window.location.pathname}
			/>

			<TemplateGallery
				onSelect={(templateId, examplePrompt) => {
					applyTemplate(templateId);
					setValue(examplePrompt);
				}}
			/>
		</div>
	);
}
