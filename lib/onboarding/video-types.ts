import {
	BookOpen,
	Camera,
	Compass,
	FilmSlate,
	Globe,
	Heart,
	HelpCircle,
	LightningFilled,
	MagicSmile,
	MagicVideo,
	Monitor,
	Music,
	PlayCircle,
	ProportionsPortrait,
	Smile,
	Star,
	Tag,
	type IconComponent,
} from "@/components/ui/icon";
import type { MediaNeeds } from "./media-needs";

/** What someone says they will make, and the media it takes. */
export type VideoType = {
	id: string;
	label: string;
	Icon: IconComponent;
	/** The tile's shape in the picker. */
	orientation: "portrait" | "landscape";
	/** Stills stand in until each type has its own clip. */
	media: string;
	example: string;
	needs: MediaNeeds;
};

const FILM: MediaNeeds = {
	text: "required",
	videos: "required",
	music: "required",
	images: "optional",
	speech: "optional",
};

export const VIDEO_TYPES = [
	{
		id: "short-films",
		label: "Short films",
		Icon: FilmSlate,
		orientation: "landscape",
		media: "/onboarding/short-films.webp",
		example: "A noir short about a robot detective",
		needs: FILM,
	},
	{
		id: "shorts",
		label: "Shorts and Reels",
		Icon: ProportionsPortrait,
		orientation: "portrait",
		media: "/onboarding/shorts.webp",
		example: "A vertical hook about the best street food in Tokyo",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
		},
	},
	{
		id: "anime",
		label: "Anime",
		Icon: MagicSmile,
		orientation: "landscape",
		media: "/onboarding/anime.webp",
		example: "An anime episode about drifting",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			speech: "recommended",
			images: "optional",
		},
	},
	{
		id: "micro-dramas",
		label: "Micro-dramas",
		Icon: Heart,
		orientation: "portrait",
		media: "/onboarding/micro-dramas.webp",
		example: "A 10-episode office romance with a twist",
		needs: FILM,
	},
	{
		id: "music-videos",
		label: "Music videos",
		Icon: Music,
		orientation: "landscape",
		media: "/onboarding/music-videos.webp",
		example: "A dreamy music video for a synthwave song",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			images: "optional",
		},
	},
	{
		id: "ugc-ads",
		label: "UGC ads",
		Icon: Camera,
		orientation: "portrait",
		media: "/onboarding/ugc-ads.webp",
		example: "A selfie-style review of running shoes",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "trailers",
		label: "Trailers",
		Icon: PlayCircle,
		orientation: "landscape",
		media: "/onboarding/trailers.webp",
		example: "A trailer for a space western",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			sound: "recommended",
			speech: "recommended",
		},
	},
	{
		id: "product-launches",
		label: "Product launches",
		Icon: LightningFilled,
		orientation: "landscape",
		media: "/onboarding/product-launches.webp",
		example: "A launch video for a note-taking app",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			speech: "recommended",
			images: "recommended",
		},
	},
	{
		id: "faceless",
		label: "Faceless videos",
		Icon: MagicVideo,
		orientation: "portrait",
		media: "/onboarding/faceless.webp",
		example: "Five strange facts about deep-sea fish",
		needs: { text: "required", speech: "required", images: "required" },
	},
	{
		id: "animation",
		label: "Animation",
		Icon: Smile,
		orientation: "landscape",
		media: "/onboarding/animation.webp",
		example: "A cartoon about a cat who runs a bakery",
		needs: { text: "required", videos: "required", speech: "recommended" },
	},
	{
		id: "ads",
		label: "Ads",
		Icon: Tag,
		orientation: "landscape",
		media: "/onboarding/ads.webp",
		example: "A 15-second ad for a cold brew brand",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
			images: "recommended",
		},
	},
	{
		id: "explainers",
		label: "Explainers",
		Icon: HelpCircle,
		orientation: "landscape",
		media: "/onboarding/explainers.webp",
		example: "How compound interest works, in 60 seconds",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			videos: "recommended",
			music: "recommended",
		},
	},
	{
		id: "kids-stories",
		label: "Kids stories",
		Icon: Star,
		orientation: "portrait",
		media: "/onboarding/kids-stories.webp",
		example: "A bedtime story about a brave little cloud",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			music: "recommended",
		},
	},
	{
		id: "documentaries",
		label: "Documentaries",
		Icon: Globe,
		orientation: "landscape",
		media: "/onboarding/documentaries.webp",
		example: "A short history of the bicycle",
		needs: {
			text: "required",
			speech: "required",
			videos: "required",
			music: "recommended",
			images: "recommended",
		},
	},
	{
		id: "product-demos",
		label: "Product demos",
		Icon: Monitor,
		orientation: "landscape",
		media: "/onboarding/product-demos.webp",
		example: "A 45-second demo of a budgeting app",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "audiobooks",
		label: "Audiobooks",
		Icon: BookOpen,
		orientation: "landscape",
		media: "/onboarding/audiobooks.webp",
		example: "Chapter one of a cozy mystery, read aloud",
		needs: {
			text: "required",
			music: "required",
			speech: "required",
			sound: "recommended",
		},
	},
	{
		id: "exploring",
		label: "Just exploring",
		Icon: Compass,
		orientation: "landscape",
		media: "/onboarding/exploring.webp",
		example: "Surprise me",
		needs: {
			text: "required",
			images: "recommended",
			videos: "recommended",
			speech: "recommended",
			music: "recommended",
			sound: "recommended",
		},
	},
] as const satisfies readonly VideoType[];

export const videoTypesFor = (ids: readonly string[]): VideoType[] =>
	VIDEO_TYPES.filter(({ id }) => ids.includes(id));
