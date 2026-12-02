const CELL_PX = 2;
const FRAME_MS = 1000 / 30;
const ATLAS_WIDTH = 2048;
const SPEED = 1.6;
const STILLS_PER_FRAME = 8;

const VERTEX = `#version 300 es
void main() {
	vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uOrigin;
uniform float uTime, uSeed, uCell;
out vec4 o;

float bayer2(vec2 a) { a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
float bayer4(vec2 a) { return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(.5 * a) * .25 + bayer2(a); }

float field(vec2 p, float t) {
	vec2 q = p * 1.6;
	for (int i = 0; i < 4; i++) {
		float fi = float(i);
		q += .35 * vec2(sin(q.y * 1.7 + t * .4 + fi), cos(q.x * 1.5 - t * .35 + fi * 1.3));
	}
	return .5 + .5 * sin(q.x * 1.3 + q.y * .9);
}

void main() {
	vec2 res = uRes / uCell;
	vec2 cell = floor((gl_FragCoord.xy - uOrigin) / uCell);
	cell.y = res.y - 1. - cell.y;
	vec2 c = cell + .5;
	vec2 p = (c - .5 * res) / res.y * 1.1;
	float on = step(bayer8(c), field(p, uTime + uSeed * 17.));
	o = vec4(0., 0., 0., on);
}`;

type Size = { width: number; height: number };
type Job = Size & { cell: number; seed: number };
export type Placement = Size & { x: number; y: number };

/** Lays sizes left to right in rows of `rowWidth`, returning each one's spot and the extent they fill. */
export function packRows(
	sizes: Size[],
	rowWidth: number,
): { placements: Placement[]; width: number; height: number } {
	let x = 0;
	let y = 0;
	let rowHeight = 0;
	let width = 0;
	const placements = sizes.map((size) => {
		if (x + size.width > rowWidth) {
			y += rowHeight;
			x = 0;
			rowHeight = 0;
		}
		const placement = { x, y, ...size };
		x += size.width;
		width = Math.max(width, x);
		rowHeight = Math.max(rowHeight, size.height);
		return placement;
	});
	return { placements, width, height: y + rowHeight };
}

function context2d(
	canvas: HTMLCanvasElement,
	settings?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
	const context = canvas.getContext("2d", settings);
	if (!context) throw new Error("Couldn't draw the generating animation");
	return context;
}

function createProgram(gl: WebGL2RenderingContext) {
	const program = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, FRAGMENT],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) throw new Error("Couldn't create the loader shader");
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
			throw new Error(gl.getShaderInfoLog(shader) ?? "Loader shader failed");
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS))
		throw new Error(gl.getProgramInfoLog(program) ?? "Loader program failed");
	return program;
}

/** Draws every job into one atlas and reads it back, so any number of tiles costs one context. Null without WebGL2. */
function createAtlas() {
	const canvas = document.createElement("canvas");
	canvas.width = ATLAS_WIDTH;
	const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
	if (!gl) return null;
	const program = createProgram(gl);
	gl.useProgram(program);
	gl.bindVertexArray(gl.createVertexArray());
	const uniform = (name: string) => gl.getUniformLocation(program, name);
	const uRes = uniform("uRes");
	const uOrigin = uniform("uOrigin");
	const uTime = uniform("uTime");
	const uSeed = uniform("uSeed");
	const uCell = uniform("uCell");
	let pixels = new ImageData(1, 1);

	return function render(jobs: Job[], time: number) {
		const { placements, width, height } = packRows(jobs, ATLAS_WIDTH);
		if (canvas.height < height) canvas.height = height;
		gl.uniform1f(uTime, time);
		placements.forEach(({ x, y, width, height }, i) => {
			gl.viewport(x, y, width, height);
			gl.uniform2f(uRes, width, height);
			gl.uniform2f(uOrigin, x, y);
			gl.uniform1f(uSeed, jobs[i].seed);
			gl.uniform1f(uCell, jobs[i].cell);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		});
		if (pixels.width !== width || pixels.height !== height)
			pixels = new ImageData(width, height);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels.data);
		return { pixels, placements };
	};
}

type Tile = {
	element: HTMLElement;
	seed: number;
	moving: boolean;
	visible: boolean;
	/** The layout size its still frame was drawn at, so a resize redraws it. */
	drawnAt: string;
};

const sizeOf = (element: HTMLElement) =>
	`${element.offsetWidth}x${element.offsetHeight}`;

/** A tile's job at `scale` atlas pixels per on-screen pixel, keeping cells `CELL_PX` on screen. */
function jobOf({ element, seed }: Tile, scale: (width: number) => number) {
	const { width, height } = element.getBoundingClientRect();
	const s = scale(width);
	return {
		width: Math.max(1, Math.round(width * s)),
		height: Math.max(1, Math.round(height * s)),
		cell: CELL_PX * s,
		seed,
	};
}

function createRenderer() {
	const atlas = createAtlas();
	if (!atlas) return () => undefined;
	const render = atlas;
	const still = document.createElement("canvas");
	// On the CPU, so encoding a still never waits on a GPU readback.
	const stillContext = context2d(still, { willReadFrequently: true });
	const tiles = new Map<Element, Tile>();
	const moving = new Set<Tile>();
	const stills = new Set<Tile>();
	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			const tile = tiles.get(entry.target);
			if (!tile) continue;
			tile.visible = entry.isIntersecting;
			if (!tile.moving) queueStill(tile);
			else if (tile.visible) moving.add(tile);
			else moving.delete(tile);
		}
		schedule();
	});
	const resizes = new ResizeObserver((entries) => {
		for (const entry of entries) {
			const tile = tiles.get(entry.target);
			if (tile) queueStill(tile);
		}
		schedule();
	});
	let frame = 0;
	let last = 0;

	function queueStill(tile: Tile) {
		if (tile.visible && tile.drawnAt !== sizeOf(tile.element)) stills.add(tile);
		else stills.delete(tile);
	}

	function schedule() {
		if (!frame && (moving.size || stills.size))
			frame = requestAnimationFrame(tick);
	}

	function tick(now: number) {
		frame = 0;
		if (stills.size) drawStills();
		if (moving.size && now - last >= FRAME_MS) {
			last = now;
			drawMoving(now);
		}
		schedule();
	}

	function drawMoving(now: number) {
		const shown = [...moving];
		const jobs = shown.map((tile) => jobOf(tile, () => 1 / CELL_PX));
		const colors = shown.map(({ element }) => getComputedStyle(element).color);
		const { pixels, placements } = render(jobs, (now / 1000) * SPEED);
		placements.forEach(({ x, y, width, height }, i) => {
			const canvas = shown[i].element as HTMLCanvasElement;
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width;
				canvas.height = height;
			}
			const context = context2d(canvas);
			context.putImageData(pixels, -x, -y, x, y, width, height);
			context.globalCompositeOperation = "source-in";
			context.fillStyle = colors[i];
			context.fillRect(0, 0, width, height);
			context.globalCompositeOperation = "source-over";
		});
	}

	function drawStills() {
		const shown = [...stills].slice(0, STILLS_PER_FRAME);
		const jobs = shown.map((tile) =>
			jobOf(tile, (width) => Math.min(devicePixelRatio, ATLAS_WIDTH / width)),
		);
		const sizes = shown.map(({ element }) => sizeOf(element));
		const { pixels, placements } = render(jobs, 0);
		placements.forEach(({ x, y, width, height }, i) => {
			still.width = width;
			still.height = height;
			stillContext.putImageData(pixels, -x, -y, x, y, width, height);
			const tile = shown[i];
			tile.drawnAt = sizes[i];
			still.toBlob((blob) => mask(tile, sizes[i], blob));
			stills.delete(tile);
		});
	}

	function mask(tile: Tile, size: string, blob: Blob | null) {
		if (!blob) throw new Error("Couldn't draw the still dither");
		const current = () =>
			tile.drawnAt === size && tiles.get(tile.element) === tile;
		if (!current()) return;
		const reader = new FileReader();
		reader.onerror = () => {
			throw reader.error;
		};
		reader.onload = () => {
			if (!current()) return;
			const image = `url(${reader.result})`;
			tile.element.style.setProperty("mask-image", image);
			tile.element.style.setProperty("-webkit-mask-image", image);
		};
		// A data: URL, since Chrome applies a blob: mask a frame late and blanks the tile.
		reader.readAsDataURL(blob);
	}

	return function add(element: HTMLElement, isMoving: boolean) {
		const tile = {
			element,
			seed: Math.random(),
			moving: isMoving,
			visible: false,
			drawnAt: "",
		};
		tiles.set(element, tile);
		observer.observe(element);
		if (!isMoving) resizes.observe(element);
		return () => {
			moving.delete(tile);
			stills.delete(tile);
			tiles.delete(element);
			observer.unobserve(element);
			resizes.unobserve(element);
		};
	};
}

let renderer: ReturnType<typeof createRenderer> | undefined;

const add = (element: HTMLElement | null, isMoving: boolean) => {
	if (!element) return;
	renderer ??= createRenderer();
	return renderer(element, isMoving);
};

/** A ref that animates its canvas with the generating dither, tinted by its CSS `color`. */
export const animateDither = (canvas: HTMLCanvasElement | null) =>
	add(canvas, true);

/** A ref that masks its element with a still frame of the dither, redrawn when it resizes. */
export const stillDither = (element: HTMLElement | null) => add(element, false);
