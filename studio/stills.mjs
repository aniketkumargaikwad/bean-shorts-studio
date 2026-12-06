// Render preview stills for QA: node stills.mjs <id> <sec> <sec> ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id, ...secs] = process.argv.slice(2);
const gl = process.env.REMOTION_GL ?? 'angle'; // 'swangle' on GPU-less cloud servers
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comp = await selectComposition({serveUrl, id: 'Episode', inputProps: {id}, chromiumOptions: {gl}});
for (const s of secs) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(parseFloat(s) * 30));
  await renderStill({serveUrl, composition: comp, frame, output: `out/stills/${id}_${s}.jpg`, imageFormat: 'jpeg', jpegQuality: 70, inputProps: {id}, chromiumOptions: {gl}, scale: 0.5});
  console.log('ok', s);
}
