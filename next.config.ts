import type { NextConfig } from "next";
import { BLOB_BASE_URL } from "./lib/blob";
import { isLocalMode } from "./lib/local-mode";

// Must list every blob host lib/blob.ts and lib/api/asset-bundle.ts read, or an optimized <Image> 404s.
const blobUrls = [process.env.NEXT_PUBLIC_BLOB_URL, BLOB_BASE_URL].filter(
	(url): url is string => Boolean(url),
);
const blobPatterns = blobUrls.map((url) => new URL(`${url}/**`));
const blobOrigins = blobUrls.map((url) => new URL(url).origin);

const SECURITY_HEADERS = [
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "X-Frame-Options", value: "SAMEORIGIN" },
	{
		key: "Strict-Transport-Security",
		value: "max-age=63072000; includeSubDomains; preload",
	},
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{
		key: "Content-Security-Policy",
		value: `font-src 'self' data: ${blobOrigins.join(" ")}`,
	},
];

// Each API response names the deployment that served it, so a stale tab can tell.
const deploymentId = process.env.NEXT_DEPLOYMENT_ID;
const DEPLOYMENT_HEADERS = deploymentId
	? [
			{
				source: "/api/:path*",
				headers: [{ key: "x-deployment-id", value: deploymentId }],
			},
		]
	: [];

const nextConfig: NextConfig = {
	devIndicators: { position: "bottom-right" },
	// @remotion/renderer loads its compositor binary at runtime; mediabunny must load once per process
	serverExternalPackages: ["@remotion/renderer", "mediabunny"],
	images: {
		remotePatterns: blobPatterns,
		// Local mode serves the blob store from 127.0.0.1
		dangerouslyAllowLocalIP: isLocalMode(),
	},
	experimental: {
		agentUpgrade: "security",
		optimizePackageImports: [
			"radix-ui",
			"@dnd-kit/core",
			"@dnd-kit/sortable",
			"@dnd-kit/utilities",
			"lodash",
		],
	},
	async headers() {
		return [
			{ source: "/:path*", headers: SECURITY_HEADERS },
			...DEPLOYMENT_HEADERS,
		];
	},
};

const loadConfig = async (): Promise<NextConfig> => {
	if (process.env.ANALYZE !== "true") return nextConfig;
	const { default: withBundleAnalyzer } = await import("@next/bundle-analyzer");
	return withBundleAnalyzer({ enabled: true })(nextConfig);
};

export default loadConfig;
