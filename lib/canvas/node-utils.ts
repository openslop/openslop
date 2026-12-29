import { Element, Node } from "slate";
import { nanoid } from "nanoid";

export const makeNodeId = () => nanoid(16);

export const assignIdRecursively = (node: Node) => {
	if (Element.isElement(node)) {
		node.id ||= makeNodeId();
		node.children.forEach(assignIdRecursively);
	}
};
