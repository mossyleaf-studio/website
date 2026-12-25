import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import symfonyPlugin from 'vite-plugin-symfony';

const assetsDir = process.env.ASSETS_DIR ?? 'build';
const devPort = Number(process.env.VITE_DEV_PORT ?? 5175);

export default defineConfig({
    plugins: [vue(), symfonyPlugin()],
    base: `/${assetsDir}/`,
    server: {
        host: '0.0.0.0',
        port: 5175,
        strictPort: true,
        origin: `http://localhost:${devPort}`,
    },
    build: {
        outDir: `public/${assetsDir}`,
        emptyOutDir: true,
        rollupOptions: {
            input: {
                site: './assets/site.js',
                admin: './assets/admin.js',
                auth: './assets/auth.js',
                shop: './assets/shop.js',
            },
        },
    },
    test: {
        projects: [
            { extends: true, test: { name: 'node', environment: 'node', include: ['assets/**/*.test.js'], exclude: ['assets/**/*.dom.test.js'] } },
            { extends: true, test: { name: 'dom', environment: 'happy-dom', include: ['assets/**/*.dom.test.js'] } },
        ],
    },
});
