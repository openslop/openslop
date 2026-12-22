import {
	BookOpen,
	Camera,
	Compass,
	Eye,
	FilmSlate,
	Globe,
	Heart,
	Lightbulb,
	Moon,
	Motion,
	Music,
	Pencil,
	ProportionsPortrait,
	Repeat,
	Search,
	Smile,
	Sparkles,
	Tag,
	Transition,
	type IconComponent,
} from "@/components/ui/icon";
import { blobAsset } from "@/lib/blob";
import type { MediaNeeds } from "./media-needs";

/** What someone says they will make, and the media it takes. */
export type FormatType = {
	id: string;
	label: string;
	Icon: IconComponent;
	orientation: "portrait" | "landscape";
	media: string;
	example: string;
	needs: MediaNeeds;
};

const onboardingAsset = (name: string) => blobAsset("onboarding", name);

const FILM: MediaNeeds = {
	text: "required",
	videos: "required",
	music: "required",
	images: "optional",
	speech: "optional",
};

/** Ordered for 3-column CSS masonry so top rows feature core formats with mixed orientations. */
export const FORMAT_TYPES = [
	{
		id: "micro-dramas",
		label: "Micro-dramas",
		Icon: Heart,
		orientation: "portrait",
		media: onboardingAsset("drama.mp4"),
		example: "Short vertical dramas with big twists",
		needs: FILM,
	},
	{
		id: "pov-stories",
		label: "POV and lifestyle",
		Icon: Eye,
		orientation: "landscape",
		media: onboardingAsset("lifestyle.mp4"),
		example: "First-person vlogs and aesthetic scenes",
		needs: {
			text: "required",
			videos: "required",
			speech: "recommended",
			music: "recommended",
			sound: "recommended",
		},
	},
	{
		id: "ads",
		label: "Product ads",
		Icon: Tag,
		orientation: "portrait",
		media: onboardingAsset("ad.mp4"),
		example: "Clean product spots that stop the scroll",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
			images: "recommended",
		},
	},
	{
		id: "documentaries",
		label: "Documentaries",
		Icon: Globe,
		orientation: "landscape",
		media: onboardingAsset("documentary.mp4"),
		example: "Mini-docs on history, science, and more",
		needs: {
			text: "required",
			speech: "required",
			videos: "required",
			music: "recommended",
			images: "recommended",
		},
	},
	{
		id: "true-crime",
		label: "True crime",
		Icon: Search,
		orientation: "landscape",
		media: onboardingAsset("true-crime.mp4"),
		example: "Dark mysteries and unsolved cases",
		needs: {
			text: "required",
			speech: "required",
			videos: "required",
			music: "required",
			sound: "recommended",
		},
	},
	{
		id: "ambience",
		label: "Looping ambience",
		Icon: Repeat,
		orientation: "landscape",
		media: onboardingAsset("bit-art-study.mp4"),
		example: "Cozy lo-fi loops and chill backgrounds",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			sound: "recommended",
			images: "optional",
		},
	},
	{
		id: "exploring",
		label: "Just exploring",
		Icon: Compass,
		orientation: "landscape",
		media: onboardingAsset("exploring.mp4"),
		example: "A little of everything, try it all",
		needs: {
			text: "required",
			images: "recommended",
			videos: "recommended",
			speech: "recommended",
			music: "recommended",
			sound: "recommended",
		},
	},
	{
		id: "explainers",
		label: "Explainers",
		Icon: Lightbulb,
		orientation: "landscape",
		media: onboardingAsset("explainer.mp4"),
		example: "Clear visual guides to tricky topics",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			videos: "recommended",
			music: "recommended",
		},
	},
	{
		id: "shorts",
		label: "Shorts and Reels",
		Icon: ProportionsPortrait,
		orientation: "portrait",
		media: onboardingAsset("shorts-reels.mp4"),
		example: "Quick clips for TikTok, Reels, and Shorts",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
		},
	},
	{
		id: "music-videos",
		label: "Music videos",
		Icon: Music,
		orientation: "landscape",
		media: onboardingAsset("music-video.mp4"),
		example: "Visuals synced to your track's beat",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			images: "optional",
		},
	},
	{
		id: "anime",
		label: "Anime",
		Icon: Sparkles,
		orientation: "portrait",
		media: onboardingAsset("anime.mp4"),
		example: "Anime scenes, openings, and episodes",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			speech: "recommended",
			images: "optional",
		},
	},
	{
		id: "stickman-explainers",
		label: "Stickman explainers",
		Icon: Pencil,
		orientation: "landscape",
		media: onboardingAsset("stickman.mp4"),
		example: "Funny stickman stories and hot takes",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
		},
	},
	{
		id: "bedtime-stories",
		label: "Bedtime stories",
		Icon: Moon,
		orientation: "portrait",
		media: onboardingAsset("sleep-story.mp4"),
		example: "Calm illustrated tales to wind down to",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			music: "required",
			sound: "recommended",
		},
	},
	{
		id: "childrens-animation",
		label: "Children's animation",
		Icon: Smile,
		orientation: "portrait",
		media: onboardingAsset("kids-animation.mp4"),
		example: "Fun cartoons and adventures for kids",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "animation",
		label: "Animation",
		Icon: Motion,
		orientation: "landscape",
		media: onboardingAsset("animation.mp4"),
		example: "2D, 3D, and stylized animated stories",
		needs: { text: "required", videos: "required", speech: "recommended" },
	},
	{
		id: "cinematic",
		label: "Cinematic",
		Icon: FilmSlate,
		orientation: "landscape",
		media: onboardingAsset("cinematic.mp4"),
		example: "Short films and big-screen scenes",
		needs: FILM,
	},
	{
		id: "motion-graphics",
		label: "Motion graphics",
		Icon: Transition,
		orientation: "landscape",
		media: onboardingAsset("kids.mp4"),
		example: "Bold graphics and visual essays",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "ugc-ads",
		label: "UGC ads",
		Icon: Camera,
		orientation: "portrait",
		media: onboardingAsset("ugc.mp4"),
		example: "Creator-style reviews and unboxings",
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
		media: onboardingAsset("audiobook.mp4?v=2"),
		example: "Spoken books, audio dramas, and podcasts",
		needs: {
			text: "required",
			speech: "required",
			music: "recommended",
			sound: "recommended",
		},
	},
] as const satisfies readonly FormatType[];

export const formatTypesFor = (ids: readonly string[]): FormatType[] =>
	FORMAT_TYPES.filter(({ id }) => ids.includes(id));
