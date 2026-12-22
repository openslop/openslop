import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TEMPLATES } from "@/lib/templates/templates";
import TemplateGallery from "../template-gallery";

it("names each template card by its text, with a decorative image", () => {
	const html = renderToStaticMarkup(<TemplateGallery onSelect={vi.fn()} />);
	const alts = [...html.matchAll(/<img[^>]*alt="([^"]*)"/g)].map(
		([, alt]) => alt,
	);
	expect(alts).toEqual(TEMPLATES.map(() => ""));
});
