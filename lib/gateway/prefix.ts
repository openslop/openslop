import { isByokProvider } from "@/lib/connectors/provider-catalog";
import type { Provider } from "@/lib/connectors/types";

export const OPENSLOP_API_PREFIX = "/api/v1";

export const THIRD_PARTY_API_PREFIX = "/api/third-party";

export const apiPrefixFor = (provider: Provider): string =>
	isByokProvider(provider) ? THIRD_PARTY_API_PREFIX : OPENSLOP_API_PREFIX;
