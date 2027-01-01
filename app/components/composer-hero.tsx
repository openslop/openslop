"use client";

import { useRef, useState } from "react";
import { ArrowLeft, RobotFill } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { useOpenWorkspace } from "./canvas/workspace-context";
import { useEditorPanel } from "@/app/components/canvas/panel/editor-panel-context";
import { LeaveLink } from "./leave-link";
import { useTemplate } from "@/lib/templates/use-template";
import { useSloppy } from "./sloppy/sloppy-provider";
import ComposerCopilot from "./copilot/composer-copilot";
import TemplateGallery from "./template-gallery";
import { greetingFor } from "./greetings";
import { useProjectId } from "@/lib/project/project-provider";
import { useProject } from "@/lib/project/use-project";
import { useClientValue } from "@/lib/components/use-client-value";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { isLocalMode } from "@/lib/local-mode";
import { createClient } from "@/lib/supabase/client";
import { openSettings } from "@/lib/settings/use-settings";
import { toastError } from "@/lib/toast-error";
import { balanceLevel, readBalanceUsd } from "@/lib/user/balance";
import { cn } from "@/lib/utils";
import { useProviderKeyLookup } from "./models/use-provider-keys";
import { AddFundsDialog } from "./settings/add-funds-dialog";

const localHour = () => new Date().getHours();

function BackToMySlopLink() {
	return (
		<Button variant="panel" size="sm" asChild className="mb-4 self-start">
			<LeaveLink href="/">
				<ArrowLeft />
				Back to My Slop
			</LeaveLink>
		</Button>
	);
}

export default function ComposerHero() {
	const openWorkspace = useOpenWorkspace();
	const { setActive } = useEditorPanel();
	const { applyTemplate } = useTemplate();
	const { send } = useSloppy();
	const setBrief = useProject((state) => state.setBrief);
	const hour = useClientValue<number | undefined>(localHour, undefined);
	const projectId = useProjectId();
	const [addingFunds, setAddingFunds] = useState(false);
	const submittingRef = useRef(false);
	const textModel = useDefaultModels().text;
	const missingKey = !useProviderKeyLookup()(textModel.provider);

	const openWorkspaceWithSloppy = () => {
		setActive("sloppy");
		openWorkspace();
	};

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
				onSubmit={(message) => {
					if (submittingRef.current) return;
					if (missingKey) return openSettings("models", textModel.provider);
					submittingRef.current = true;
					void outOfHostedFunds()
						.then((empty) => {
							if (empty) return setAddingFunds(true);
							openWorkspaceWithSloppy();
							send(message);
							setBrief("");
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
				onClick={openWorkspaceWithSloppy}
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
					setBrief(examplePrompt);
				}}
			/>
		</div>
	);
}
