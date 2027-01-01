import type { ModelMessage } from "ai";

/** A tool call that showed the model an image, as the app's tools return one. */
export const lookAt = (file: string): ModelMessage[] => [
	{
		role: "assistant",
		content: [
			{
				type: "tool-call",
				toolCallId: file,
				toolName: "view_result",
				input: {},
			},
		],
	},
	{
		role: "tool",
		content: [
			{
				type: "tool-result",
				toolCallId: file,
				toolName: "view_result",
				output: {
					type: "content",
					value: [
						{
							type: "file",
							mediaType: "image/*",
							data: { type: "url", url: new URL(`https://cdn.test/${file}`) },
						},
					],
				},
			},
		],
	},
];
