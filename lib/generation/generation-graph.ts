import isEqual from "lodash/isEqual";
import mapValues from "lodash/mapValues";
import pickBy from "lodash/pickBy";
import memoizeOne from "memoize-one";
import { shallow } from "zustand/shallow";
import { resolveElementConnector } from "@/lib/canvas/element-connector";
import { isGeneratable, type GeneratableElement } from "@/lib/canvas/types";
import { isExcluded } from "@/lib/connectors/prompt-additions";
import type { ConnectorPlugin } from "@/lib/connectors/types";
import { getPromptText } from "./inputs";
import type { BuildContext, ElementNode, NodeId } from "./graph";

type Declared = { reads: string; dependencies: GeneratableElement };

/** What the plugins declare of one kind, by label; a label two plugins share is refused, an empty value left out. */
export const pluginRecords = <K extends keyof Declared>(
	plugins: ConnectorPlugin[],
	kind: K,
	element: GeneratableElement,
	ctx: BuildContext,
): Record<string, Declared[K]> => {
	const records = plugins.flatMap((plugin) =>
		(plugin[kind] ?? []).map((declare) => declare(element, ctx)),
	);
	const labels = records.flatMap(Object.keys);
	const repeated = labels.find((label, i) => labels.indexOf(label) !== i);
	if (repeated) throw new Error(`Two plugins declare "${repeated}"`);
	return pickBy(Object.assign({}, ...records));
};

/** `request` is not compared: it is how a node is sent, not what it reads. */
const isUnchanged = (before: ElementNode, after: ElementNode) =>
	shallow(before.dependsOn, after.dependsOn) &&
	isEqual(before.inputs, after.inputs);

export class GenerationGraph {
	private readonly nodes = new Map<NodeId, ElementNode>();
	private readonly previousNodes: Map<NodeId, ElementNode>;
	private readonly visiting = new Set<NodeId>();
	private readonly generatable: Map<NodeId, GeneratableElement>;

	constructor(
		private readonly ctx: BuildContext,
		previous?: GenerationGraph,
	) {
		this.previousNodes = previous?.nodes ?? new Map();
		this.generatable = new Map(
			ctx.canvas.filter(isGeneratable).map((element) => [element.id, element]),
		);
	}

	resolve = (element: GeneratableElement): ElementNode =>
		this.build(this.generatable.get(element.id) ?? element);

	private build(element: GeneratableElement): ElementNode {
		const { id } = element;
		const cached = this.nodes.get(id);
		if (cached) return cached;
		if (this.visiting.has(id))
			throw new Error(`Cyclic generation dependency at "${id}"`);
		this.visiting.add(id);

		try {
			const { registry, canvas } = this.ctx;
			const connector = resolveElementConnector(element, registry, canvas);
			const plugins = (connector.config.plugins ?? []).filter(
				({ name }) => !isExcluded(name, element),
			);
			return this.intern({
				id,
				inputs: {
					prompt: getPromptText(element),
					attributes: element.generationAttributes ?? {},
					reads: pluginRecords(plugins, "reads", element, this.ctx),
				},
				dependsOn: this.dependenciesOf(element, plugins),
				elementType: element.type,
				request: {
					connectorType: connector.type,
					model: connector.model,
					config: connector.config,
					projectId: this.ctx.projectId,
				},
			});
		} finally {
			this.visiting.delete(id);
		}
	}

	private dependenciesOf(
		element: GeneratableElement,
		plugins: ConnectorPlugin[],
	) {
		return mapValues(
			pluginRecords(plugins, "dependencies", element, this.ctx),
			(target) => this.build(target),
		);
	}

	private intern(node: ElementNode) {
		const previous = this.previousNodes.get(node.id);
		const kept = previous && isUnchanged(previous, node) ? previous : node;
		this.nodes.set(node.id, kept);
		return kept;
	}
}

export const createGraphFor = () => {
	let graph: GenerationGraph | undefined;
	return memoizeOne(
		(buildContext: () => BuildContext, ..._revision: unknown[]) => {
			graph = new GenerationGraph(buildContext(), graph);
			return graph;
		},
	);
};

export const buildNode = (
	element: GeneratableElement,
	ctx: BuildContext,
): ElementNode => new GenerationGraph(ctx).resolve(element);

export const buildNodes = (
	elements: GeneratableElement[],
	ctx: BuildContext,
): ElementNode[] => elements.map(new GenerationGraph(ctx).resolve);
