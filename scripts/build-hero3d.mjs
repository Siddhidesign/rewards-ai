// Bundles the 3D hero (three.js, tree-shaken) into a single static file for the home page.
import { build } from 'esbuild';
await build({
  entryPoints: ['scripts/hero3d/scene.js'],
  bundle: true, minify: true, format: 'iife', target: 'es2020',
  outfile: 'public/home/hero3d.js', legalComments: 'eof',
});
console.log('built public/home/hero3d.js');
