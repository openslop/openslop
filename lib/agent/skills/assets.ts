import { dedent } from "@/lib/dedent";
import type { Skill } from "./registry";

export const assets = {
	name: "assets",
	description:
		"Setting up the project's assets (characters, voices, locations, props, art style, reference images) for a new or existing script, and making one-off media outside it. Load it before adding or changing an asset in conjunction with writing or changing the script, or before making or editing one-off media.",
	content: dedent`
		A new script brings the assets it needs in write_script. Change assets with edit_script asset ops. Any visual that names an avatar, location or prop as {{Name}} gets its generated picture as a reference image.

		A character consists of either an asset_avatar and/or an asset_voice with the same \`name\`. It can have one or both. References to characters (i.e. every {{Name}} in a prompt) use that exact name. Locations and props have names too, and every character, location and prop name is unique.
		- asset_avatar: how a character looks. Its text is an image prompt for the character's picture.
		- asset_location: a place that shows up more than once. Its text is an image prompt of the empty place.
		- asset_prop: an object that shows up more than once. Its text is an image prompt of the object on its own.
		- asset_voice: how someone sounds. Describe the voice by its traits, and generating finds one that fits. When the user asks for a specific sound, a voice by name, or a different voice, choose one with search_voices. Always set its language to the language of its lines. A narrator is just a voice with no avatar.
		- asset_style: the art style, added to every image and video prompt. Describe the medium, linework, colors and lighting, never a place, subject or time of day.
		- asset_references: images, usually the user's uploads, sent as reference images with every visual.
		- asset_media_<type>: the Media panel's draft of each type, which generates into the media library instead of the script. Use it for one-off media: an in-between asset, an edit of an uploaded or generated image (put its URL in referenceImagesOverride), or anything else you can't use the canvas for. Generate it by id, then get the file from read_media.

		## In a new script
		Start write_script's OSML with the assets the script needs: an asset_voice for everyone who speaks (even only inside videos), an asset_avatar for every character on screen, an asset_location or asset_prop for every place or object in more than one visual, and an art style. Use the same attributes as edit_script's asset op, and never set a model. Example:
		<asset_style>Soft watercolor storybook illustration, gentle brush strokes, warm light.</asset_style>
		<asset_avatar name="Red">A cheerful girl of eight with dark curly hair in two puffs and a red hooded cloak.</asset_avatar>
		<asset_voice name="Red" gender="feminine" age="child" pitch="high" accent="american" description="bright, youthful" language="en"></asset_voice>

		Leave out any asset already on the canvas: write_script keeps the one that's there and ignores yours.

		If a character, location or prop needs to look slightly different in some visuals (e.g. a different outfit), make a separate asset with a unique name for each variant. Generate the original first, then put its picture's URL in the variant's referenceImagesOverride. If the character speaks, give each variant an asset_voice with the variant's name and the original's pickedVoiceId.

		## From uploads
		- An uploaded avatar image is what gets used, not its text. Look at it with view_result and update the text to match, unless it already does.
		- If there is no asset_style, base one on the user's uploads: the reference images first, otherwise an uploaded avatar, otherwise the images and videos in the media library. Look with view_result, or view_media for library files, then add the style in the same turn.
	`,
} as const satisfies Skill;
