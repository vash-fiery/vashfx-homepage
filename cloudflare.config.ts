import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "vashfx-homepage",
		compatibilityDate: "2026-11-28",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "worker/index.ts",
		observability: {
			enabled: true,
			headSamplingRate: 1,
			redactQueryString: false,
			logs: {
				enabled: true,
				headSamplingRate: 1,
				invocationLogs: true,
				persist: true,
			},
			traces: {
				enabled: true,
				headSamplingRate: 1,
				persist: true,
			},
			issues: {
				enabled: true,
			},
		},
		assets: {
			notFoundHandling: "404-page",
			runWorkerFirst: [
				"/api/*",
			],
		},
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
