import {
	Camera,
	Compass,
	Eye,
	Globe,
	Heart,
	Lightbulb,
	Moon,
	Motion,
	Music,
	Pencil,
	ProportionsPortrait,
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
export type VideoType = {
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

export const VIDEO_TYPES = [
	{
		id: "ads",
		label: "Product ads",
		Icon: Tag,
		orientation: "portrait",
		media: onboardingAsset("ad.mp4"),
		example:
			"Polished spots, hero shots, and scroll-stopping hooks for any product",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
			images: "recommended",
		},
	},
	{
		id: "animation",
		label: "Animation",
		Icon: Motion,
		orientation: "landscape",
		media: onboardingAsset("animation.mp4"),
		example: "Stylized 2D, 3D, and papercraft stories brought to life",
		needs: { text: "required", videos: "required", speech: "recommended" },
	},
	{
		id: "anime",
		label: "Anime",
		Icon: Sparkles,
		orientation: "portrait",
		media: onboardingAsset("anime.mp4"),
		example: "Expressive anime scenes, openings, and serialized arcs",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			speech: "recommended",
			images: "optional",
		},
	},
	{
		id: "documentaries",
		label: "Documentaries",
		Icon: Globe,
		orientation: "landscape",
		media: onboardingAsset("documentary.mp4"),
		example: "Narrated mini-docs on history, science, and real-world stories",
		needs: {
			text: "required",
			speech: "required",
			videos: "required",
			music: "recommended",
			images: "recommended",
		},
	},
	{
		id: "micro-dramas",
		label: "Micro-dramas",
		Icon: Heart,
		orientation: "portrait",
		media: onboardingAsset("drama.mp4"),
		example: "Bite-sized vertical dramas, cliffhangers, and character arcs",
		needs: FILM,
	},
	{
		id: "explainers",
		label: "Explainers",
		Icon: Lightbulb,
		orientation: "landscape",
		media: onboardingAsset("explainer.mp4"),
		example: "Clear visual breakdowns that make complex topics click",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			videos: "recommended",
			music: "recommended",
		},
	},
	{
		id: "ugc-ads",
		label: "UGC ads",
		Icon: Camera,
		orientation: "portrait",
		media: onboardingAsset("ugc.mp4"),
		example:
			"Creator-style testimonials, unboxings, and handheld product hooks",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "music-videos",
		label: "Music videos",
		Icon: Music,
		orientation: "landscape",
		media: onboardingAsset("music-video.mp4"),
		example: "Rhythm-synced visuals, surreal worlds, and cinematic mood pieces",
		needs: {
			text: "required",
			videos: "required",
			music: "required",
			images: "optional",
		},
	},
	{
		id: "shorts",
		label: "Shorts and Reels",
		Icon: ProportionsPortrait,
		orientation: "portrait",
		media: onboardingAsset("shorts-reels.mp4"),
		example: "Fast-paced vertical clips built for TikTok, Reels, and Shorts",
		needs: {
			text: "required",
			videos: "required",
			music: "recommended",
			speech: "recommended",
		},
	},
	{
		id: "motion-graphics",
		label: "Motion graphics",
		Icon: Transition,
		orientation: "landscape",
		media: onboardingAsset("kids.mp4"),
		example: "Kinetic typography, 2D vector stories, and clean visual essays",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "childrens-animation",
		label: "Children's animation",
		Icon: Smile,
		orientation: "portrait",
		media: onboardingAsset("kids-animation.mp4"),
		example: "Playful animated cartoons, adventures, and characters for kids",
		needs: {
			text: "required",
			videos: "required",
			speech: "required",
			music: "recommended",
		},
	},
	{
		id: "pov-stories",
		label: "POV and lifestyle",
		Icon: Eye,
		orientation: "landscape",
		media: onboardingAsset("lifestyle.mp4"),
		example: "First-person vignettes, aesthetic vlogs, and atmospheric worlds",
		needs: {
			text: "required",
			videos: "required",
			speech: "recommended",
			music: "recommended",
			sound: "recommended",
		},
	},
	{
		id: "bedtime-stories",
		label: "Bedtime stories",
		Icon: Moon,
		orientation: "portrait",
		media: onboardingAsset("sleep-story.mp4"),
		example: "Calming illustrated tales with soothing narration and soft music",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
			music: "required",
			sound: "recommended",
		},
	},
	{
		id: "stickman-explainers",
		label: "Stickman explainers",
		Icon: Pencil,
		orientation: "landscape",
		media: onboardingAsset("stickman.mp4"),
		example: "Punchy, sketch-style stickman commentary and comedic breakdowns",
		needs: {
			text: "required",
			speech: "required",
			images: "required",
		},
	},
	{
		id: "true-crime",
		label: "True crime",
		Icon: Search,
		orientation: "landscape",
		media: onboardingAsset("true-crime.mp4"),
		example:
			"Suspenseful narrated mysteries, cold cases, and dark investigations",
		needs: {
			text: "required",
			speech: "required",
			videos: "required",
			music: "required",
			sound: "recommended",
		},
	},
	{
		id: "exploring",
		label: "Just exploring",
		Icon: Compass,
		orientation: "landscape",
		media: onboardingAsset("exploring.mp4"),
		example:
			"A little bit of everything — experiment freely across styles and formats",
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
