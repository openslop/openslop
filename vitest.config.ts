import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
	resolve: { alias: { "@": __dirname } },
	test: {
		setupFiles: ["./vitest.setup.ts"],
		mockReset: true,
		restoreMocks: true,
		unstubEnvs: true,
		unstubGlobals: true,
		exclude: [...configDefaults.exclude, "e2e/**", ".claude/worktrees/**"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json-summary"],
			include: ["lib/**", "app/api/**"],
			thresholds: {
				statements: 86,
				branches: 83,
				functions: 84,
				lines: 87,
			},
		},
	},
});
