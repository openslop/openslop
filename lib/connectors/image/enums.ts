/** What every image model returns, JPEG first since every video model takes a JPEG frame. */
export const RASTER_IMAGE_FORMATS = ["jpg", "png", "webp"] as const;

export const IMAGE_FORMATS = [...RASTER_IMAGE_FORMATS, "svg", "gif"] as const;
export type ImageFormat = (typeof IMAGE_FORMATS)[number];

export const IMAGE_MIME_TYPES: Record<ImageFormat, string> = {
	jpg: "image/jpeg",
	png: "image/png",
	webp: "image/webp",
	svg: "image/svg+xml",
	gif: "image/gif",
};

/** A stored SVG keeps its .svg extension, the only way to spot one by URL. */
export const isSvgUrl = (url: string) => /\.svg(?:[?#]|$)/i.test(url);
export const isGifUrl = (url: string) => /\.gif(?:[?#]|$)/i.test(url);

export const EFFECT_TYPES = ["smoke", "rain", "orbs", "lightning"] as const;
export type EffectType = (typeof EFFECT_TYPES)[number];
