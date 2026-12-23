import React from 'react';
import {Composition, Still, staticFile} from 'remotion';
import {Avatar, Banner, BrandProps, Watermark} from './brand/Brand';
import {MotionKitDemo} from './engine/Motion';
import {Bean3DTroughEn, Bean3DTroughHi} from './engine/Bean3DPreview';
import {FULL_FRAMES, TroughFullEn, TroughFullHi} from './engine/TroughFull';
import {StoryAvatar, StoryBanner, StoryWatermark} from './brand/StoryBrand';
import {EpisodeProps, EpisodeView, EpisodeModule, baseId} from './engine/Episode';
import {FPS, Timeline} from './engine/kit';
import {taipei101} from './episodes/taipei101';
import {emuwar} from './episodes/emuwar';
import {lightningrod} from './episodes/lightningrod';
import {expansionjoint} from './episodes/expansionjoint';
import {wheelcone} from './episodes/wheelcone';
import {deadmanswitch} from './episodes/deadmanswitch';
import {manholeround} from './episodes/manholeround';
import {catseye} from './episodes/catseye';
import {whatifearthstops} from './episodes/whatifearthstops';
import {chenab} from './episodes/chenab';
import {whatifindiagrid} from './episodes/whatifindiagrid';
import {pressurecooker} from './episodes/pressurecooker';
import {whatiffriction} from './episodes/whatiffriction';
import {whatifbrakesfail} from './episodes/whatifbrakesfail';
import {whatiflightning} from './episodes/whatiflightning';
import {whatifgravityhalf} from './episodes/whatifgravityhalf';
import {whatifgps} from './episodes/whatifgps';
import {whatifrailsignals} from './episodes/whatifrailsignals';
import {whatifcables} from './episodes/whatifcables';
import {railfirst1853} from './episodes/railfirst1853';
import {gasodor} from './episodes/gasodor';
import {vasa} from './episodes/vasa';
import {howrahbridge} from './episodes/howrahbridge';
import {gimliglider} from './episodes/gimliglider';
import {ironpillar} from './episodes/ironpillar';
import {molassesflood} from './episodes/molassesflood';
import {dutchdropping} from './episodes/dutchdropping';
import {deadtown} from './episodes/deadtown';
import {pilotmeals} from './episodes/pilotmeals';
import {dancingplague} from './episodes/dancingplague';
import {japantrain} from './episodes/japantrain';
import {yamaguchi} from './episodes/yamaguchi';
import {elevator} from './episodes/elevator';
import {burjkhalifa} from './episodes/burjkhalifa';
import {arenatunnel} from './episodes/arenatunnel';
import {romanaqueduct} from './episodes/romanaqueduct';
import {submarinedive} from './episodes/submarinedive';
import {planewindows} from './episodes/planewindows';
import {pinlock} from './episodes/pinlock';
import {panama} from './episodes/panama';
import {ballast} from './episodes/ballast';
import {eiffelsold} from './episodes/eiffelsold';
import {pisatower} from './episodes/pisatower';
import {greatwallrice} from './episodes/greatwallrice';
import {eiffelgrows} from './episodes/eiffelgrows';
import {monalisa} from './episodes/monalisa';
import {silkyara} from './episodes/silkyara';
import {monalisa_a} from './episodes/monalisa_a';
import {monalisa_b} from './episodes/monalisa_b';
import {silkyara_a} from './episodes/silkyara_a';
import {silkyara_b} from './episodes/silkyara_b';
import {prince} from './episodes/prince';
import {monalisa_toon} from './episodes/monalisa_toon';
import {ashtray} from './episodes/ashtray';
import {hachiko} from './episodes/hachiko';
import {fuseswitch} from './episodes/fuseswitch';
import {microwave} from './episodes/microwave';
import {pambanbridge} from './episodes/pambanbridge';

/** Register every episode module here (id must match public/episodes/<id>). */
export const EPISODES: Record<string, EpisodeModule> = {lightningrod, whatifbrakesfail,whatiflightning, fuseswitch, deadmanswitch, whatifrailsignals, catseye, whatifcables, whatifearthstops, chenab,pressurecooker, railfirst1853, whatiffriction, whatifgravityhalf, whatifgps, vasa, howrahbridge, gimliglider, arenatunnel, dutchdropping, taipei101, emuwar, expansionjoint, whatifindiagrid, gasodor, ironpillar, molassesflood, pilotmeals, dancingplague, japantrain, yamaguchi, elevator, burjkhalifa,planewindows, pinlock, panama, ballast, eiffelsold, pisatower, greatwallrice, eiffelgrows, submarinedive, deadtown, monalisa, silkyara, monalisa_a, monalisa_b, silkyara_a, silkyara_b, prince, monalisa_toon, ashtray, hachiko, romanaqueduct, microwave, pambanbridge, manholeround, wheelcone};

const Ep: React.FC<EpisodeProps> = ({id, tl}) => <EpisodeView mod={EPISODES[baseId(id)]} tl={tl as Timeline} />;

const BRAND_DEFAULT: BrandProps = {name: 'Bean Explains', handle: '@BeanExplains', tagline: 'Weird true stories. How things really work.', subline: 'In 60 seconds', schedule: 'NEW SHORT EVERY DAY',
  primary: '#FFC83D', secondary: '#1D1D22', accent: '#2F6FD6', background: '#FFF4D6', mascot: '#2F6FD6', lang: 'en'};

export const RemotionRoot: React.FC = () => (
  <>
    <Still id="BrandAvatar" component={Avatar} width={800} height={800} defaultProps={BRAND_DEFAULT} />
    <Still id="BrandBanner" component={Banner} width={2560} height={1440} defaultProps={BRAND_DEFAULT} />
    <Still id="BrandWatermark" component={Watermark} width={150} height={150} defaultProps={BRAND_DEFAULT} />
    <Still id="StoryAvatar" component={StoryAvatar} width={800} height={800} defaultProps={{lang: 'hi' as const}} />
    <Still id="StoryBanner" component={StoryBanner} width={2560} height={1440} defaultProps={{lang: 'hi' as const}} />
    <Still id="StoryWatermark" component={StoryWatermark} width={150} height={150} defaultProps={{lang: 'hi' as const}} />
    <Composition id="MotionKitDemo" component={MotionKitDemo} fps={FPS} width={1080} height={1920} durationInFrames={150} />
    <Composition id="Bean3DTroughHi" component={Bean3DTroughHi} fps={30} width={1080} height={1920} durationInFrames={540} />
    <Composition id="Bean3DTroughEn" component={Bean3DTroughEn} fps={30} width={1080} height={1920} durationInFrames={453} />
    <Composition id="TroughFullHi" component={TroughFullHi} fps={30} width={1080} height={1920} durationInFrames={FULL_FRAMES.hi} />
    <Composition id="TroughFullEn" component={TroughFullEn} fps={30} width={1080} height={1920} durationInFrames={FULL_FRAMES.en} />
    <Composition
      id="Episode"
      component={Ep}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={300}
      defaultProps={{id: 'taipei101'} as EpisodeProps}
      calculateMetadata={async ({props}) => {
        const tl: Timeline = await fetch(staticFile(`episodes/${props.id}/timeline.json`)).then((r) => r.json());
        return {durationInFrames: Math.ceil(tl.duration * FPS), props: {...props, tl}};
      }}
    />
  </>
);
