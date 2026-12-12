import { isByokProvider } from "@/lib/connectors/provider-catalog";
import type { Provider } from "@/lib/connectors/types";

const HOSTED_API_PREFIX = "/api/v1";

const BYOK_API_PREFIX = "/api/third-party";

export const apiPrefixFor = (provider: Provider): string =>
	isByokProvider(provider) ? BYOK_API_PREFIX : HOSTED_API_PREFIX;
