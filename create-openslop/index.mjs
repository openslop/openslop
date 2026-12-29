#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const FOLDER = "openslop";
const SOURCE =
	"https://codeload.github.com/openslop/openslop/tar.gz/refs/heads/master";

function fail(message) {
	console.error(`\n${message}\n`);
	process.exit(1);
}

function run(command, args, options) {
	const { status, error } = spawnSync(command, args, {
		stdio: "inherit",
		...options,
	});
	if (error) throw error;
	if (status !== 0) process.exit(status ?? 1);
}

function npm(...args) {
	run("npm", args, { cwd: FOLDER, shell: process.platform === "win32" });
}

async function download() {
	console.log(`\nDownloading OpenSlop into ./${FOLDER}\n`);
	const response = await fetch(SOURCE);
	if (!response.ok) fail(`Download failed: ${response.status} from ${SOURCE}`);
	const input = Buffer.from(await response.arrayBuffer());
	mkdirSync(FOLDER);
	// Windows can't unpack the symlinks in .claude without developer mode
	run(
		"tar",
		["-xzf", "-", "--strip-components=1", "--exclude=.claude", "-C", FOLDER],
		{ input, stdio: ["pipe", "inherit", "inherit"] },
	);
}

if (Number(process.versions.node.split(".")[0]) < 22)
	fail(
		`OpenSlop needs Node.js 22 or newer, and this is ${process.version}. Get it from https://nodejs.org`,
	);

if (!existsSync(FOLDER)) await download();
// Ctrl+C reaches npm too; wait for it to stop Supabase
process.on("SIGINT", () => {});
npm("install");
npm("run", "local");
