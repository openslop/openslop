import { dedent } from "@/lib/dedent";
import { lyricsDef } from "@/lib/connectors/music/attributes";
import { videoFormatLabel } from "@/lib/project/video-format";
import type { Skill } from "./registry";

export const musicPrompts = {
	name: "music-prompts",
	description:
		"How to write a <music> prompt as a film cue: genre, runtime, arc, mood, key and tempo, and lyrics for a song. Load it before writing or reviewing music prompts.",
	content: dedent`
		A <music> prompt is written like a film score cue. The music model sees only the prompt and gets the length from it, so include:
		- Genre, instruments and production style, and the vocal style for a song.
		- Every line to sing, for a song: in ${lyricsDef.key} if the model has it, otherwise at the end after Lyrics:.
		- Runtime as m:ss: the total of the scenes it covers. Each scene lasts its visual or its speech (estimate_speech_lengths), whichever is longer.
		- How it opens, how it changes at timestamps that match the story, and how it ends.
		- Mood, key, tempo in BPM and meter.

		- Follow the story: build and drop with it, and stay quiet under speech.
		- Start a new cue where the story changes, not every few scenes.
		- Example, 2:30 (for ${videoFormatLabel("cinematic")} type):
		  Atmospheric cinematic orchestral piece, 2:30, nighttime and reverent, building to a grand awe-struck reveal. Opens with gentle, rocking low strings and soft harp in a slow 3/4 lilt, like small boats gliding across still, dark water. Muted French horn and solo oboe carry a quiet, wondering melody; distant wordless choir hums faintly underneath. Twinkling celesta and glockenspiel suggest lantern light reflecting on the lake. At 1:10, a slow crescendo: strings rise in layers, timpani rolls softly, the choir opens up. At 1:35, full orchestral swell with majestic brass and shimmering high strings as a towering, glowing castle comes into view. Ends with the melody returning softly on solo flute over sustained strings, hushed and full of promise. Mood: mystery, awe, quiet magic, the threshold of a new life. Key: D minor resolving to D major. Tempo: 70 BPM. Fantasy film score, lush full orchestra with choir, no lyrics.
	`,
} as const satisfies Skill;
