import { defineConfig } from 'vite';

// Lets main.ts import the shader files (.vert / .frag) as plain text
export default defineConfig({
    base: './',
    plugins: [{
        name: 'shader-text',
        transform(code, id) {
            if (id.endsWith('.vert') || id.endsWith('.frag')) {
                return { code: `export default ${JSON.stringify(code)};`, map: null };
            }
        },
    }],
});
