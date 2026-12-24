"use client";

import type { ReactNode } from "react";
import { isTextUIPart } from "ai";
import { CopyButton } from "@/components/ui/copy-button";
import { Hourglass, X } from "@/components/ui/icon";
import { ICON_SIZES, TooltipIconButton } from "@/components/ui/icon-button";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { turnBlocks, type TurnBlock } from "@/lib/agent/step-runs";
import type { SloppyMessage } from "@/lib/agent/types";
import { PanelCard } from "../canvas/panel/panel-card";
import { ReplyMarkdown } from "./reply-markdown";
import { StepRun, WorkedStatus } from "./turn-status";
import { runSeconds, workedSeconds } from "./turn-display";

function UserBubble({ text, action }: { text: string; action?: ReactNode }) {
	return (
		<div className="flex max-w-[88%] shrink-0 items-start gap-1 self-end rounded-xl rounded-br-sm bg-user-message px-3 py-2 text-label text-user-message-foreground">
			<p className="min-w-0 whitespace-pre-wrap wrap-break-word">{text}</p>
			{action}
		</div>
	);
}

/** One bubble per message the user sent, since queued ones go out together. */
export function UserMessage({ message }: { message: SloppyMessage }) {
	return message.parts
		.filter(isTextUIPart)
		.map((part, index) => <UserBubble key={index} text={part.text} />);
}

export function QueuedMessage({
	text,
	onRemove,
}: {
	text: string;
	onRemove: () => void;
}) {
	return (
		<div className="flex items-center justify-end gap-2">
			<SimpleTooltip label="Queued">
				<span className="text-muted-foreground">
					<Hourglass size={ICON_SIZES.header} />
				</span>
			</SimpleTooltip>
			<UserBubble
				text={text}
				action={
					<TooltipIconButton
						label="Remove from queue"
						variant="onUserMessage"
						size="sm"
						className="-my-1 -mr-1.5"
						onClick={onRemove}
					>
						<X />
					</TooltipIconButton>
				}
			/>
		</div>
	);
}

function ReplyText({ text, streaming }: { text: string; streaming: boolean }) {
	return (
		<div className="group/reply">
			<PanelCard>
				<div className="pr-6 text-label text-foreground">
					<ReplyMarkdown text={text} streaming={streaming} />
				</div>
				<CopyButton
					text={text}
					label="Copy reply"
					size="sm"
					className="absolute top-2 right-2 opacity-0 group-hover/reply:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
				/>
			</PanelCard>
		</div>
	);
}

/** A turn that has streamed nothing yet still shows its first run, waiting on its first step. */
const FIRST_RUN: TurnBlock[] = [{ kind: "run", index: 0, steps: [] }];

export function AgentTurn({
	message,
	streaming,
}: {
	message: SloppyMessage;
	streaming: boolean;
}) {
	const blocks = turnBlocks(message.parts);
	const rows = streaming && blocks.length === 0 ? FIRST_RUN : blocks;

	return (
		<>
			{rows.map((block, index) =>
				block.kind === "reply" ? (
					<ReplyText
						key={index}
						text={block.part.text}
						streaming={streaming && block.part.state === "streaming"}
					/>
				) : (
					<StepRun
						key={index}
						steps={block.steps}
						live={streaming && index === rows.length - 1}
						seconds={runSeconds(message.metadata, block.index, index === 0)}
					/>
				),
			)}
			{!streaming && blocks.some((block) => block.kind === "run") && (
				<WorkedStatus seconds={workedSeconds(message.metadata)} />
			)}
		</>
	);
}
