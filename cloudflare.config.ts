import { bindings, defineConfig } from '@cloudflare/config';

export default defineConfig({
	worker: {
		name: 'links',
		compatibilityDate: '2026-12-18',
		observability: {
			enabled: true,
			traces: {
				enabled: true
			}
		},
		env: {
			DB: bindings.d1({
				id: 'f172ea93-20f3-435b-b1bf-f6674c322d25',
				name: 'links-db'
			})
		}
	}
});
