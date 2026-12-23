"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toastError } from "@/lib/toast-error";
import { uploadFile } from "./upload-file";
import {
	type AcceptedFile,
	acceptedTypes,
	partitionFiles,
	type FileKind,
	type Upload,
} from "./upload-files";

/** Spreadsheets and documents copy a picture of the text beside the text itself. */
const carriesRichText = ({ types }: DataTransfer) =>
	types.includes("text/plain") && types.includes("text/html");

const carriesFiles = (data: DataTransfer) => data.types.includes("Files");

/** The browser opens a file dropped outside a drop zone, navigating away from the app. */
function useBlockStrayFileDrops() {
	useEffect(() => {
		const block = (e: DragEvent) => {
			if (e.dataTransfer && carriesFiles(e.dataTransfer)) e.preventDefault();
		};
		window.addEventListener("dragover", block);
		window.addEventListener("drop", block);
		return () => {
			window.removeEventListener("dragover", block);
			window.removeEventListener("drop", block);
		};
	}, []);
}

export function useFileUpload<K extends FileKind>({
	kinds,
	onUpload,
	multiple = false,
}: {
	kinds: readonly K[];
	onUpload: (uploads: Upload<K>[]) => void | Promise<void>;
	multiple?: boolean;
}) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [uploading, setUploading] = useState<AcceptedFile<K>[]>([]);
	const [isDraggingOver, setIsDraggingOver] = useState(false);

	useBlockStrayFileDrops();

	const upload = async (candidates: File[]) => {
		const { accepted, rejected } = await partitionFiles(candidates, kinds);
		for (const { name, reason } of rejected)
			toastError(`${name} ${reason}`, "Not uploaded");

		const files = multiple ? accepted : accepted.slice(0, 1);
		if (files.length === 0) return;

		setUploading((current) => [...current, ...files]);
		try {
			const results = await Promise.allSettled(
				files.map(async ({ file, kind }) => ({
					kind,
					name: file.name,
					url: await uploadFile(kind, file),
				})),
			);
			const uploads: Upload<K>[] = [];
			for (const result of results) {
				if (result.status === "fulfilled") uploads.push(result.value);
				else toastError(result.reason);
			}
			// Store and state updates render in separate passes; one commit keeps placeholders from showing beside what replaced them.
			await flushSync(() => {
				setUploading((current) => current.filter((f) => !files.includes(f)));
				return uploads.length > 0 ? onUpload(uploads) : undefined;
			});
		} catch (error) {
			toastError(error);
		}
	};

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		await upload(Array.from(e.target.files ?? []));
		if (inputRef.current) inputRef.current.value = "";
	};

	const inputElement = (
		<input
			ref={inputRef}
			type="file"
			accept={acceptedTypes(kinds)}
			multiple={multiple}
			className="hidden"
			onChange={handleFileChange}
		/>
	);

	const dropZoneProps = {
		onDragOver: (e: React.DragEvent) => {
			if (!carriesFiles(e.dataTransfer)) return;
			e.preventDefault();
			e.dataTransfer.dropEffect = "copy";
			setIsDraggingOver(true);
		},
		onDragLeave: (e: React.DragEvent) => {
			if (
				e.relatedTarget instanceof Node &&
				e.currentTarget.contains(e.relatedTarget)
			)
				return;
			setIsDraggingOver(false);
		},
		onDrop: (e: React.DragEvent) => {
			if (!carriesFiles(e.dataTransfer)) return;
			setIsDraggingOver(false);
			if (e.isDefaultPrevented()) return;
			e.preventDefault();
			void upload(Array.from(e.dataTransfer.files));
		},
		onPaste: (e: React.ClipboardEvent) => {
			const files = Array.from(e.clipboardData.files);
			if (files.length === 0 || e.isDefaultPrevented()) return;
			if (carriesRichText(e.clipboardData)) return;
			e.preventDefault();
			void upload(files);
		},
	};

	return {
		openPicker: () => inputRef.current?.click(),
		uploading,
		inputElement,
		dropZoneProps,
		isDraggingOver,
	};
}
