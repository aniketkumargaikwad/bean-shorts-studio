import {Config} from '@remotion/cli/config';
// 'angle' uses the laptop GPU; the cloud servers have none, so the workflow sets REMOTION_GL=swangle.
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as 'angle' | 'swangle' | undefined) ?? 'angle');
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY ?? 2));
