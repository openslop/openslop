"use client";

import {
	memo,
	useCallback,
	useEffect,
	useState,
	type ComponentProps,
} from "react";
import { useStickToBottom } from "use-stick-to-bottom";
import { Button } from "@/components/ui/button";
import { ChevronDown, Plus } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { scrollableAncestor } from "@/lib/components/scroll-into-container";
import { cn } from "@/lib/utils";
import type { SloppyMessage } from "@/lib/agent/types";
import { AgentTurn, QueuedMessage, UserMessage } from "./sloppy-message";
import { useSloppy, useSloppyMessages } from "./sloppy-provider";
import { WAIT_FOR_SLOPPY } from "./turn-display";

const EMPTY_HINT = "Ask Sloppy to change the script however you want.";

const PENDING_TURN: SloppyMessage = {
	id: "pending",
	role: "assistant",
	parts: [],
};

/** A settled message never changes, so only the one being streamed re-renders. */
const Row = memo(function Row({
	message,
	streaming,
	entering,
}: {
	message: SloppyMessage;
	streaming: boolean;
	entering: boolean;
}) {
	return (
		<li className={cn("flex flex-col gap-2", entering && "animate-fadeInUp")}>
			<span className="sr-only">
				{message.role === "user" ? "You said" : "Sloppy said"}
			</span>
			{message.role === "user" ? (
				<UserMessage message={message} />
			) : (
				<AgentTurn message={message} streaming={streaming} />
			)}
		</li>
	);
});

function QueuedRow({
	follow,
	...queued
}: ComponentProps<typeof QueuedMessage> & { follow: () => void }) {
	useEffect(() => {
		follow();
	}, [follow]);
	return (
		<li className="animate-fadeInUp">
			<span className="sr-only">You queued</span>
			<QueuedMessage {...queued} />
		</li>
	);
}

function Transcript({
	messages,
	loading,
	follow,
}: {
	messages: SloppyMessage[];
	loading: boolean;
	follow: () => void;
}) {
	const { queued, unqueue } = useSloppy();
	const [restoredCount] = useState(messages.length);
	const sentId = messages.findLast((message) => message.role === "user")?.id;
	const [restoredSentId] = useState(sentId);
	useEffect(() => {
		if (sentId !== restoredSentId) follow();
	}, [sentId, restoredSentId, follow]);

	if (messages.length === 0) {
		return (
			<p className="px-1 text-label text-muted-foreground">{EMPTY_HINT}</p>
		);
	}

	const rows =
		loading && messages.at(-1)?.role === "user"
			? [...messages, PENDING_TURN]
			: messages;

	return (
		<ol className="flex flex-col gap-3">
			{rows.map((message, index) => (
				<Row
					key={index}
					message={message}
					streaming={loading && index === rows.length - 1}
					entering={index >= restoredCount}
				/>
			))}
			{queued.map((message, index) => (
				<QueuedRow
					key={index}
					text={message.text}
					onRemove={() => unqueue(message)}
					follow={follow}
				/>
			))}
		</ol>
	);
}

function newChatBlocker(loading: boolean, empty: boolean) {
	if (loading) return WAIT_FOR_SLOPPY;
	if (empty) return "This chat is already empty";
	return null;
}

export function NewChatButton() {
	const empty = useSloppyMessages().length === 0;
	const { loading, newConversation } = useSloppy();
	const blocker = newChatBlocker(loading, empty);
	return (
		<TooltipIconButton
			label={blocker ?? "New chat"}
			ariaLabel="New chat"
			variant="quiet"
			unavailable={blocker !== null}
			onClick={newConversation}
		>
			<Plus />
		</TooltipIconButton>
	);
}

export function SloppyPanel() {
	const messages = useSloppyMessages();
	const { loading, conversationId } = useSloppy();
	const { scrollRef, contentRef, isAtBottom, scrollToBottom } =
		useStickToBottom({ initial: "instant" });
	const ref = useCallback(
		(element: HTMLDivElement | null) => {
			contentRef(element);
			scrollRef(element && scrollableAncestor(element));
		},
		[contentRef, scrollRef],
	);

	return (
		<div
			ref={ref}
			role="log"
			aria-busy={loading}
			className="flex flex-col gap-3"
		>
			<Transcript
				key={conversationId}
				messages={messages}
				loading={loading}
				follow={scrollToBottom}
			/>
			<div className="sticky bottom-2 flex h-0 justify-center">
				{!isAtBottom && (
					<Button
						variant="secondary"
						size="xs"
						className="absolute bottom-0 animate-fadeInUp shadow-elevation-3"
						onClick={() => scrollToBottom()}
					>
						<ChevronDown />
						Jump to latest
					</Button>
				)}
			</div>
		</div>
	);
}
