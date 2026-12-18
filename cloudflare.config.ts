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
				id: '00000000-0000-0000-0000-000000000000',
				name: 'links-db'
			})
		}
	}
});
