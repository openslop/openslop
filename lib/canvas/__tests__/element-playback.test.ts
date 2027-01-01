import { describe, expect, it } from "vitest";
import { durationDef } from "@/lib/connectors/attributes/common";
import { optionsOf } from "@/lib/connectors/attributes/schema";
import { modelEntry } from "@/lib/connectors/models";
import { DEFAULT_VIDEO_MODEL } from "@/lib/connectors/video/models";
import { VOLUME, volumeToGain } from "../element-attributes";
import {
	getDuration,
	getLoop,
	getLoops,
	getMotion,
	getVolume,
	getVolumeGain,
} from "../element-playback";
import {
	DEFAULT_DURATION_SEC,
	DEFAULT_LOOPS,
	TOGGLE_OFF,
	VOLUME_OPTIONS,
	type ContentElement,
} from "../types";
import { element } from "./_assets";

const el = (
	type: ContentElement["type"],
	attributes: Record<string, string> = {},
) => element("e1", type, "", attributes);

const NOT_OFFERED = ["not-a-number", "", "  ", "NaN", "Infinity", "-5"];

describe("getVolume", () => {
	it("reads every option the slider offers, including 0", () => {
		for (const volume of VOLUME_OPTIONS) {
			expect(getVolume(el("music", { volume }))).toBe(Number(volume));
		}
	});

	it("falls back to its schema's default when missing or not offered", () => {
		for (const volume of [...NOT_OFFERED, "42"]) {
			expect(getVolume(el("sound", { volume }))).toBe(5);
		}
		expect(getVolume(el("sound"))).toBe(5);
	});

	it("plays an element with no volume setting as recorded", () => {
		expect(getVolume(el("image"))).toBe(VOLUME.max);
	});
});

describe("getVolumeGain", () => {
	it("is the volume on the decibel taper", () => {
		expect(getVolumeGain(el("music", { volume: "5" }))).toBe(volumeToGain(5));
		expect(getVolumeGain(el("music", { volume: "0" }))).toBe(0);
		expect(getVolumeGain(el("music"))).toBe(1);
	});
});

describe("getLoop", () => {
	it("falls back to its schema's default", () => {
		expect(getLoop(el("video"))).toBe(true);
		expect(getLoop(el("video", { loop: TOGGLE_OFF }))).toBe(false);
	});

	it("is off for an element that can't loop", () => {
		expect(getLoop(el("sound"))).toBe(false);
	});
});

describe("getLoops", () => {
	it("reads any whole count from 1, with no ceiling", () => {
		expect(getLoops(el("music", { loops: "4" }))).toBe(4);
		expect(getLoops(el("music", { loops: "999999999" }))).toBe(999999999);
	});

	it("falls back to once when missing or not offered", () => {
		for (const loops of [...NOT_OFFERED, "0", "4.7"]) {
			expect(getLoops(el("music", { loops }))).toBe(Number(DEFAULT_LOOPS));
		}
		expect(getLoops(el("music"))).toBe(Number(DEFAULT_LOOPS));
		expect(getLoops(el("speech"))).toBe(Number(DEFAULT_LOOPS));
	});
});

describe("getMotion", () => {
	it("reads a known effect", () => {
		expect(getMotion(el("image", { motion: "kenBurnsIn" }))).toBe("kenBurnsIn");
	});

	it("falls back to none when missing, unknown, or not offered", () => {
		expect(getMotion(el("image"))).toBe("none");
		expect(getMotion(el("image", { motion: "not-an-effect" }))).toBe("none");
		expect(getMotion(el("sound"))).toBe("none");
	});
});

describe("getDuration", () => {
	it("reads every option the picker offers", () => {
		const def = durationDef(modelEntry("video", DEFAULT_VIDEO_MODEL));
		for (const duration of optionsOf(def)) {
			expect(getDuration(el("video", { duration }))).toBe(Number(duration));
		}
	});

	it("reads up to the longest its own model generates", () => {
		const seedance = { provider: "runware", model: "Seedance 2.6" };
		expect(getDuration(el("video", { ...seedance, duration: "30" }))).toBe(30);
	});

	it("falls back to its schema's default when missing or not offered", () => {
		for (const duration of [...NOT_OFFERED, "1", "99", "7.5"]) {
			expect(getDuration(el("video", { duration }))).toBe(DEFAULT_DURATION_SEC);
		}
		expect(getDuration(el("video"))).toBe(DEFAULT_DURATION_SEC);
	});
});
