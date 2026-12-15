import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'embed-silbon-audio',
      transform(code, id) {
        if (!id.endsWith('ProceduralAudioSynth.ts')) return;
        const audio = readFileSync('public/audio/silbon-whistle.mp3').toString('base64');
        return code.replaceAll('./audio/silbon-whistle.mp3', 'data:audio/mpeg;base64,' + audio);
      }
    },
    viteSingleFile()
  ],
  build: {
    outDir: 'dist-portable',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  }
});
