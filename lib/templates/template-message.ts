import type { Template } from "./templates";

/**
 * The message Sloppy gets: the prefix the pill shows, finished by the brief.
 * The composer decides whether a template applies; this decides how it reads.
 */
export function templateMessage(
	template: Template | undefined,
	brief: string,
): string {
	return template ? `${template.promptPrefix} ${brief.trim()}` : brief;
}
