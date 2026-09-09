import { defineConfig } from 'vite';

// Relative base so the build works both at a domain root and under a
// GitHub Pages project subpath (https://<user>.github.io/<repo>/).
export default defineConfig({ base: './' });
