/** A third-party logo in `public/logos/`, with a white copy where the dark theme would hide it. */
export type Logo = { light: string; dark?: string };

export const logo = (name: string, { dark = false } = {}): Logo => ({
	light: `/logos/${name}.svg`,
	...(dark && { dark: `/logos/${name}-white.svg` }),
});
