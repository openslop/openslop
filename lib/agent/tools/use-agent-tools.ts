"use client";

import { useCallback, useRef } from "react";
import { useSlateStatic } from "slate-react";
import difference from "lodash/difference";
import map from "lodash/map";
import partition from "lodash/partition";
import pick from "lodash/pick";
import { voiceOf } from "@/lib/canvas/assets";
import { findElementById, requireElement } from "@/lib/canvas/editor-ops";
import { serializeOSMLWithScenes } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import { estimateSpeechLengths } from "@/lib/canvas/spoken-words";
import { isGeneratable, outputKindOf } from "@/lib/canvas/types";
import { estimateRuntime } from "@/lib/render/estimate-runtime";
import { estimateVisualSpans } from "@/lib/render/visual-spans";
import {
	captionElements,
	autoCaptionElements,
	withoutCaptions,
} from "@/lib/captions/auto-captions";
import { useCaptionMedia } from "@/lib/captions/use-caption-media";
import { resolveModel } from "@/lib/connectors/models";
import { HttpTTSGateway } from "@/lib/gateway/http";
import { uploadedMedia } from "@/lib/project/media";
import { useProjectId } from "@/lib/project/project-provider";
import {
	useElementHistoryStore,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import { buildNode, buildNodes } from "@/lib/generation/generation-graph";
import { hasPrompt } from "@/lib/generation/graph";
import { needsGeneration } from "@/lib/generation/staleness";
import { staleReason } from "@/lib/generation/stale-reason";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { activeVersionIndex } from "@/lib/generation/versions";
import { findProviderKey } from "@/lib/connectors/provider-key";
import { applyRefineOps } from "@/lib/script/refine/apply-ops";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { until } from "@/lib/store/until";
import { useAccountStoreHandle } from "@/lib/user/account-store-provider";
import {
	commitUploaded,
	isUploadable,
	uploadedResult,
} from "@/lib/upload/uploaded-result";
import { elementResult, resultView } from "../element-result";
import { elementState } from "../element-state";
import { PROJECT_SETTERS, type AgentToolContext } from "./context";
import { executeToolCall } from "./registry";

export function useAgentTools() {
	const editor = useSlateStatic();
	// Slate replaces the children on every change, so a reference check spots any edit.
	const lastRead = useRef<typeof editor.children>(undefined);
	const store = useProjectStoreHandle();
	const account = useAccountStoreHandle();
	const queue = useGenerationQueue();
	const history = useElementHistoryStore();
	const buildContext = useBuildContext();
	const projectId = useProjectId();
	const captionMedia = useCaptionMedia();

	return useCallback(
		(
			call: { toolName: string; input: unknown },
			interrupted: AgentToolContext["interrupted"],
		) => {
			const markScriptRead = () => {
				lastRead.current = editor.children;
			};
			const isScriptReadCurrent = () => lastRead.current === editor.children;
			const ctx: AgentToolContext = {
				readScript: () => serializeOSMLWithScenes(editor.children),
				markScriptRead,
				isScriptReadCurrent,
				estimateSpeechLengths: () => estimateSpeechLengths(editor.children),
				estimateVisualSpans: () =>
					estimateVisualSpans(editor.children, queue.getVersion),
				estimateRuntime: () =>
					estimateRuntime(
						editor.children,
						store.getState().videoSettings,
						queue.getVersion,
					),
				elementResult: async (id) => {
					const element = findElementById(editor, id)?.[0];
					return element && elementResult(element, queue.getGeneration(id));
				},
				elementHistory: async (id) => {
					requireElement(editor, id);
					history.load(id);
					await until(history, (h) => h.status(id) !== "loading");
					if (history.status(id) === "failed")
						throw new Error(`Could not read the history of ${id}. Try again.`);
					const versions = history.get(id);
					return {
						versions,
						activeIndex: activeVersionIndex(versions, queue.getVersion(id)),
					};
				},
				elementStates: () => {
					const context = buildContext();
					return buildNodes(context.canvas.filter(isGeneratable), context).map(
						(node) =>
							elementState(
								node.id,
								queue.getGeneration(node.id),
								staleReason(node, queue),
							),
					);
				},
				generate: (ids) => {
					const requireGeneratable = (id: string) => {
						const [element] = requireElement(editor, id);
						if (!isGeneratable(element))
							throw new Error(`${id} is not an element that generates media.`);
						return element;
					};
					const elements =
						ids?.map(requireGeneratable) ?? getContentElements(editor.children);
					const nodes = buildNodes(elements, buildContext()).filter(
						(node) => ids || needsGeneration(node, queue),
					);
					const [ready, skipped] = partition(
						nodes,
						(node) => hasPrompt(node) && !queue.getVersion(node.id)?.pinned,
					);
					queue.enqueueGraph(ready);
					return { queued: map(ready, "id"), skipped: map(skipped, "id") };
				},
				cancelGeneration: (ids) => {
					const running = queue.getJobIds();
					if (ids) ids.forEach((id) => queue.cancel(id));
					else queue.cancelAll();
					return {
						cancelled: running.filter((id) => queue.getJob(id) === null),
						notRunning: difference(ids, running),
					};
				},
				generationSettled: queue.settled,
				interrupted,
				readProject: () => store.getState(),
				modelDefaults: () => ({
					project: store.getState().models,
					account: account.getState().models,
				}),
				editScript: (ops) => {
					const wasReadCurrent = isScriptReadCurrent();
					const report = applyRefineOps(editor, ops);
					if (wasReadCurrent) markScriptRead();
					return report;
				},
				isConnected: (provider) =>
					findProviderKey(account.getState().providerKeys, provider) !== null,
				generateCaptions: (ids) => {
					const content = getContentElements(editor.children);
					const named = (id: string) => {
						const found = content.find((element) => element.id === id);
						if (!found)
							throw new Error(
								`There is no element ${id} in the scenes. Read the script for the ids there are.`,
							);
						return found;
					};
					return captionElements(
						queue,
						ids
							? ids.map(named)
							: withoutCaptions(
									autoCaptionElements(editor.children),
									queue.getResult,
								),
						resolveModel("captions", editor.defaultModels().captions),
						projectId,
					);
				},
				captionMedia,
				setElementResult: (id, url) => {
					const [element] = requireElement(editor, id);
					if (!isUploadable(element))
						throw new Error(
							`${id} is a ${element.type} element and can't take a file.`,
						);
					return commitUploaded(
						queue,
						buildNode(element, buildContext()),
						uploadedMedia(
							store.getState().media,
							url,
							outputKindOf(element.type),
						),
					);
				},
				viewMedia: async (item) => resultView(await uploadedResult(item)),
				searchVoices: (name, params) =>
					new HttpTTSGateway({
						projectId,
						model: resolveModel(
							"speech",
							voiceOf(editor.children, name),
							editor.defaultModels().speech,
						),
					}).searchVoices(params),
				...pick(store.getState(), PROJECT_SETTERS),
			};
			return executeToolCall(call, ctx);
		},
		[
			editor,
			store,
			account,
			queue,
			history,
			buildContext,
			projectId,
			captionMedia,
		],
	);
}
