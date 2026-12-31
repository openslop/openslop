const hasMessage = (error: unknown): error is { message: string } =>
	typeof error === "object" &&
	error !== null &&
	"message" in error &&
	typeof error.message === "string";

/** For anything a person reads. UI code reaches for `toastError` instead. */
export const errorMessage = (error: unknown): string =>
	hasMessage(error) ? error.message : String(error);
