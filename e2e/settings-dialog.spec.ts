import { spawn, type ChildProcess } from "node:child_process";
import { expect, test, type Locator } from "@playwright/test";

const HARNESS_SERVER_SCRIPT = `
import { createViteServer } from "vitest/node";

const ROOT = process.cwd();
const HARNESS_ENTRY_ID = "/__settings-harness-entry.tsx";
const NEXT_NAV_ID = "\\0virtual:next-navigation";
const NEXT_IMAGE_ID = "\\0virtual:next-image";

const HARNESS_HTML = \`<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>Settings Dialog Test</title>
	</head>
	<body>
		<div id="root"></div>
		<script type="module" src="\${HARNESS_ENTRY_ID}"></script>
	</body>
</html>\`;

const NEXT_NAV_SHIM = \`
import { useEffect, useState } from "react";

const NAV_EVENT = "openslop-test-nav";

function readSearch() {
	return window.location.search.replace(/^\\\\?/, "");
}

export function usePathname() {
	return window.location.pathname;
}

export function useSearchParams() {
	const [search, setSearch] = useState(readSearch);
	useEffect(() => {
		const sync = () => setSearch(readSearch());
		window.addEventListener(NAV_EVENT, sync);
		window.addEventListener("popstate", sync);
		return () => {
			window.removeEventListener(NAV_EVENT, sync);
			window.removeEventListener("popstate", sync);
		};
	}, []);
	return new URLSearchParams(search);
}

export function useRouter() {
	return {
		replace(url) {
			window.history.replaceState(null, "", url);
			window.dispatchEvent(new Event(NAV_EVENT));
		},
	};
}
\`;

const NEXT_IMAGE_SHIM = \`
import { createElement } from "react";
export default function Image({ unoptimized: _unoptimized, ...props }) {
	return createElement("img", props);
}
\`;

const HARNESS_ENTRY = \`
import "@/app/globals.css";
import { createRoot } from "react-dom/client";
import { SettingsDialog } from "@/app/components/settings/settings-dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserProvider } from "@/lib/user/user-provider";

const account = {
	id: "user-1",
	email: "editor@openslop.test",
	name: "Editor",
	avatarUrl: undefined,
	models: {},
};

const providerKeys = [
	{
		provider: "openslop",
		last4: "0000",
		status: "valid",
		verifiedAt: null,
		createdAt: "2026-12-01T00:00:00Z",
	},
	{
		provider: "openai",
		last4: "4242",
		status: "valid",
		verifiedAt: null,
		createdAt: "2026-12-01T00:00:00Z",
	},
];

const rootEl = document.getElementById("root");
if (rootEl) {
	createRoot(rootEl).render(
		<TooltipProvider>
			<UserProvider account={account} providerKeys={providerKeys}>
				<SettingsDialog />
			</UserProvider>
		</TooltipProvider>,
	);
}
\`;

const server = await createViteServer({
	root: ROOT,
	logLevel: "error",
	server: { port: 0, strictPort: false },
	define: {
		"process.env.NEXT_PUBLIC_OPENSLOP_LOCAL": JSON.stringify("0"),
		"process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(
			"https://placeholder.supabase.co",
		),
		"process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": JSON.stringify("placeholder"),
	},
	resolve: {
		alias: {
			"@": ROOT,
		},
	},
	plugins: [
		{
			name: "openslop-settings-harness",
			enforce: "pre",
			resolveId(id) {
				if (id === HARNESS_ENTRY_ID) return id;
				if (id === "next/navigation") return NEXT_NAV_ID;
				if (id === "next/image") return NEXT_IMAGE_ID;
				return null;
			},
			load(id) {
				if (id === HARNESS_ENTRY_ID) return HARNESS_ENTRY;
				if (id === NEXT_NAV_ID) return NEXT_NAV_SHIM;
				if (id === NEXT_IMAGE_ID) return NEXT_IMAGE_SHIM;
				return null;
			},
			configureServer(srv) {
				srv.middlewares.use(async (req, res, next) => {
					const reqPath = req.url?.split("?")[0];
					if (reqPath === "/settings-harness.html") {
						const html = await srv.transformIndexHtml(
							req.url ?? "/settings-harness.html",
							HARNESS_HTML,
						);
						res.setHeader("Content-Type", "text/html");
						res.end(html);
						return;
					}
					next();
				});
			},
		},
	],
});

await server.listen();
const localUrl = server.resolvedUrls?.local[0];
if (!localUrl) {
	console.error("Vite server failed to expose a local URL");
	process.exit(1);
}
process.stdout.write("READY " + localUrl + "settings-harness.html\\n");
`;

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: Locator): Promise<Box> {
	const box = await locator.boundingBox();
	if (!box) {
		throw new Error("Expected element to have a bounding box");
	}
	return box;
}

async function expectInsideHorizontally(
	locator: Locator,
	container: Box,
	label: string,
) {
	const box = await boxOf(locator);
	expect(box.x, `${label} left edge clipped`).toBeGreaterThanOrEqual(
		container.x - 1,
	);
	expect(box.x + box.width, `${label} right edge clipped`).toBeLessThanOrEqual(
		container.x + container.width + 1,
	);
}

function startHarnessServer(): Promise<{
	proc: ChildProcess;
	url: string;
}> {
	return new Promise((resolve, reject) => {
		const proc = spawn(process.execPath, ["--input-type=module", "-"], {
			cwd: process.cwd(),
			stdio: ["pipe", "pipe", "pipe"],
		});

		let stdout = "";
		let stderr = "";
		let settled = false;

		const timer = setTimeout(() => {
			if (!settled) {
				settled = true;
				proc.kill();
				reject(new Error(`Timed out starting Vite harness: ${stderr}`));
			}
		}, 30_000);

		proc.stdout.on("data", (chunk: Buffer) => {
			stdout += chunk.toString();
			const match = /^READY (http:\/\/\S+)$/m.exec(stdout);
			if (match && !settled) {
				settled = true;
				clearTimeout(timer);
				resolve({ proc, url: match[1] });
			}
		});

		proc.stderr.on("data", (chunk: Buffer) => {
			stderr += chunk.toString();
		});

		proc.on("exit", (code) => {
			if (!settled) {
				settled = true;
				clearTimeout(timer);
				reject(
					new Error(
						`Vite harness exited early (code ${code}): ${stderr || stdout}`,
					),
				);
			}
		});

		proc.stdin.end(HARNESS_SERVER_SCRIPT);
	});
}

test.describe("settings dialog responsive layout", () => {
	let harnessProc: ChildProcess | undefined;
	let harnessUrl = "";

	test.beforeAll(async () => {
		const started = await startHarnessServer();
		harnessProc = started.proc;
		harnessUrl = started.url;
	});

	test.afterAll(() => {
		harnessProc?.kill();
	});

	test("nav sits beside panel on wide screens and moves above panel with reachable controls on narrow screens", async ({
		page,
	}) => {
		const pageErrors: string[] = [];
		page.on("pageerror", (err) => pageErrors.push(`pageerror: ${err.message}`));

		await page.route("**/placeholder.supabase.co/**", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([]),
			});
		});

		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto(`${harnessUrl}?settings=models`);

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible({ timeout: 15_000 });
		expect(pageErrors).toEqual([]);

		const nav = dialog.getByRole("navigation", { name: "Settings" });
		const modelsNavBtn = nav.getByRole("button", { name: "Models" });
		const mcpNavBtn = nav.getByRole("button", { name: "MCP" });
		const panelHeading = dialog.getByRole("heading", { name: "Models" });
		const addProvidersBtn = dialog.getByRole("button", {
			name: "Add providers",
		});
		const resetBtn = dialog.getByRole("button", {
			name: "Reset to recommended",
		});

		await expect(addProvidersBtn).toBeVisible();
		await expect(resetBtn).toBeVisible();

		const wideDialogBox = await boxOf(dialog);
		const wideNavBox = await boxOf(nav);
		const widePanelBox = await boxOf(panelHeading);
		const wideModelsBtnBox = await boxOf(modelsNavBtn);
		const wideMcpBtnBox = await boxOf(mcpNavBtn);

		expect(wideDialogBox.width).toBeLessThanOrEqual(1280);
		expect(wideNavBox.x + wideNavBox.width).toBeLessThanOrEqual(
			widePanelBox.x + 1,
		);
		expect(wideMcpBtnBox.y).toBeGreaterThan(wideModelsBtnBox.y);
		await expectInsideHorizontally(
			addProvidersBtn,
			wideDialogBox,
			"wide Add providers",
		);
		await expectInsideHorizontally(
			resetBtn,
			wideDialogBox,
			"wide Reset to recommended",
		);

		// Narrow viewport: dialog shrinks below @2xl/dialog (42rem = 672px)
		await page.setViewportSize({ width: 375, height: 812 });

		const narrowDialogBox = await boxOf(dialog);
		const narrowNavBox = await boxOf(nav);
		const narrowPanelBox = await boxOf(panelHeading);
		const narrowModelsBtnBox = await boxOf(modelsNavBtn);
		const narrowMcpBtnBox = await boxOf(mcpNavBtn);

		expect(narrowDialogBox.width).toBeLessThanOrEqual(375);
		expect(narrowDialogBox.x).toBeGreaterThanOrEqual(0);
		expect(narrowNavBox.y + narrowNavBox.height).toBeLessThanOrEqual(
			narrowPanelBox.y + 1,
		);
		expect(Math.abs(narrowModelsBtnBox.y - narrowMcpBtnBox.y)).toBeLessThan(6);
		expect(narrowMcpBtnBox.x).toBeGreaterThan(narrowModelsBtnBox.x);

		await expectInsideHorizontally(
			addProvidersBtn,
			narrowDialogBox,
			"narrow Add providers",
		);
		await expectInsideHorizontally(
			resetBtn,
			narrowDialogBox,
			"narrow Reset to recommended",
		);

		const defaultPickers = dialog.getByRole("button", { name: /model:/ });
		const pickerCount = await defaultPickers.count();
		expect(pickerCount).toBeGreaterThan(0);
		for (let i = 0; i < pickerCount; i++) {
			await expectInsideHorizontally(
				defaultPickers.nth(i),
				narrowDialogBox,
				`narrow model picker ${i}`,
			);
		}

		// Verify provider card controls stay within the dialog at narrow width
		const replaceKeyBtn = dialog.getByRole("button", { name: "Replace key" });
		await expect(replaceKeyBtn).toBeVisible();
		await expectInsideHorizontally(
			replaceKeyBtn,
			narrowDialogBox,
			"narrow provider Replace key button",
		);

		// Navigate into Add providers view and verify controls stay reachable
		await addProvidersBtn.click();
		const searchInput = dialog.getByLabel("Search providers and models");
		const backBtn = dialog.getByRole("button", { name: "Back to settings" });
		await expect(searchInput).toBeVisible();
		await expect(backBtn).toBeVisible();
		await expectInsideHorizontally(
			searchInput,
			narrowDialogBox,
			"narrow provider search",
		);
		await expectInsideHorizontally(
			backBtn,
			narrowDialogBox,
			"narrow back button",
		);

		await backBtn.click();
		await expect(addProvidersBtn).toBeVisible();

		// Switch to MCP tab via nav and verify controls stay reachable
		await mcpNavBtn.click();
		const promptInput = dialog.getByRole("textbox", { name: "Prompt" });
		const copyPromptBtn = dialog.getByRole("button", {
			name: "Copy Prompt",
		});
		await expect(promptInput).toBeVisible();
		await expect(copyPromptBtn).toBeVisible();
		await expectInsideHorizontally(
			promptInput,
			narrowDialogBox,
			"narrow MCP prompt",
		);
		await expectInsideHorizontally(
			copyPromptBtn,
			narrowDialogBox,
			"narrow MCP copy button",
		);

		const closeBtn = dialog.getByRole("button", { name: "Close" });
		await expectInsideHorizontally(closeBtn, narrowDialogBox, "narrow close");
		await closeBtn.click();
		await expect(dialog).toBeHidden();
	});
});
