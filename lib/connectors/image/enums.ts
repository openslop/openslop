export const IMAGE_FORMATS = ["jpg", "png", "webp", "svg"] as const;
export type ImageFormat = (typeof IMAGE_FORMATS)[number];

/** What every image model can return; a model lists anything more itself. */
export const RASTER_IMAGE_FORMATS = [
	"jpg",
	"png",
	"webp",
] as const satisfies readonly ImageFormat[];

/** Every video model takes a JPEG frame; WebP is smaller but not all of them read it. */
export const DEFAULT_IMAGE_FORMAT: ImageFormat = "jpg";

export const IMAGE_MIME_TYPES: Record<ImageFormat, string> = {
	jpg: "image/jpeg",
	png: "image/png",
	webp: "image/webp",
	svg: "image/svg+xml",
};

/** Stored SVGs keep their extension, the only sign of one from its URL. */
export const isSvgUrl = (url: string) => /\.svg(?:[?#]|$)/i.test(url);

export const EFFECT_TYPES = ["smoke", "rain", "orbs", "lightning"] as const;
export type EffectType = (typeof EFFECT_TYPES)[number];
