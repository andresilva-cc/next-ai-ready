import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      middleware: 'src/middleware.ts',
      handler: 'src/handler.ts',
    },
    format: ['esm', 'cjs'],
    outExtension({ format }) {
      return { js: format === 'esm' ? '.mjs' : '.cjs' };
    },
    dts: true,
    splitting: true,
    treeshake: true,
    external: ['next', 'react', 'react-dom'],
  },
  {
    entry: {
      'components/index': 'src/components/index.ts',
    },
    format: ['esm', 'cjs'],
    outExtension({ format }) {
      return { js: format === 'esm' ? '.mjs' : '.cjs' };
    },
    dts: true,
    external: ['react', 'react-dom'],
    banner: { js: '"use client";' },
  },
]);
