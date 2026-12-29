// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
	createProject,
	deleteProject,
	type ProjectRow,
} from "@/lib/project/api";
import { toastError } from "@/lib/toast-error";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import ProjectsList from "../projects-list";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("next/navigation", () => ({
	useRouter: () => router,
}));
vi.mock("@/lib/project/api", () => ({
	createProject: vi.fn(),
	deleteProject: vi.fn(),
}));
vi.mock("@/lib/toast-error", () => ({ toastError: vi.fn() }));
vi.mock("@/app/components/user-profile", () => ({ default: () => null }));

const project = (name: string): ProjectRow => ({
	id: `id-${name}`,
	name,
	thumbnail_url: null,
	updated_at: "2026-10-16T00:00:00.000Z",
});

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const render = (...names: string[]) =>
	act(() => root.render(<ProjectsList projects={names.map(project)} />));

beforeEach(() => {
	root = createRoot(container);
	render("A", "B");
});

afterEach(() => {
	act(() => root.unmount());
});

const cardLinks = () =>
	Array.from(container.querySelectorAll<HTMLAnchorElement>("li a"));

const cardNames = () =>
	cardLinks().map((link) => link.children[1]?.textContent);

const confirmDelete = async (name: string) => {
	await click(`[aria-label="Delete ${name}"]`);
	await clickButton("Delete project");
};

const pendingDelete = () => {
	const request = Promise.withResolvers<void>();
	vi.mocked(deleteProject).mockReturnValueOnce(request.promise);
	return request;
};

const settle = () => act(async () => {});

it("links each project card to its editor", () => {
	expect(cardLinks().map((link) => link.getAttribute("href"))).toEqual([
		"/projects/id-A",
		"/projects/id-B",
	]);
});

it("opens the project New slop creates", async () => {
	vi.mocked(createProject).mockResolvedValue(project("C"));

	await clickButton("New slop");

	expect(router.push).toHaveBeenCalledExactlyOnceWith("/projects/id-C");
});

it("says so when a new project could not be created", async () => {
	vi.mocked(createProject).mockRejectedValue(new Error("Network down"));

	await clickButton("New slop");

	expect(toastError).toHaveBeenCalledOnce();
	expect(router.push).not.toHaveBeenCalled();
});

it("shows a project made since the page was cached once the list refreshes", () => {
	render("C", "A", "B");

	expect(cardNames()).toEqual(["C", "A", "B"]);
});

describe("ProjectsList delete", () => {
	it("deletes the project the user confirmed, and no other", async () => {
		await confirmDelete("B");

		expect(deleteProject).toHaveBeenCalledExactlyOnceWith("id-B");
	});

	it("hides the card while the delete is in flight and keeps it gone on success", async () => {
		const request = pendingDelete();
		router.refresh.mockImplementationOnce(() => render("B"));

		await confirmDelete("A");
		expect(cardNames()).toEqual(["B"]);
		expect(container.textContent).toContain("1 project");

		request.resolve();
		await settle();
		expect(cardNames()).toEqual(["B"]);
		expect(toastError).not.toHaveBeenCalled();
	});

	it("brings the card back with a toast when the delete fails", async () => {
		const request = pendingDelete();

		await confirmDelete("A");
		request.reject(new Error("row is locked"));
		await settle();

		expect(cardNames()).toEqual(["A", "B"]);
		expect(toastError).toHaveBeenCalledExactlyOnceWith(
			expect.any(Error),
			"Could not delete project",
		);
	});

	it("restores only the failed delete when two overlap", async () => {
		const first = pendingDelete();
		const second = pendingDelete();
		router.refresh.mockImplementationOnce(() => render("A"));

		await confirmDelete("A");
		await confirmDelete("B");
		expect(cardNames()).toEqual([]);

		second.resolve();
		first.reject(new Error("row is locked"));
		await settle();

		expect(cardNames()).toEqual(["A"]);
	});
});
