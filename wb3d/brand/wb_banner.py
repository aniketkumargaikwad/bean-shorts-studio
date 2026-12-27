"""YouTube banner 2560x1440 (phones show only the middle 1546x423). Frame 0. The Hindi line is added by wb3d/brand/pack.py."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wb_set import *
size(2560, 1440); init(0, 3); e = 1.62; PX = 3.60 / 2560; cx = -560 * PX; wall(e, cx, (6, 4))
A = lambda p: (lean(p), grip(p, 'R', cx, e, 212), grip(p, 'L', cx, e, -32))
WOW = {'browOuterUp': 1.0, 'browInnerUp': .9, 'eyeWide': .8, 'jawOpen': .45, 'mouthSmile': .7, 'cheekSquint': .2, 'mouthUpperUp': .35}
hero(e, cx, [(0, WOW)], (cx + .1, -3.2, e + .02), [A], up=.125, y=.262)
white = mat('tw', '#f7f9ff', rough=.35); lime = mat('tl', LIME, rough=.3, glow=.75)
text('WHATS BEYOND', cx + .355, e + .030, .222, white); text('3D', cx + .355, e - .215, .222, lime)
gm = mat('gm', '#ffb21e', rough=.35, Metallic=.4); gm2 = mat('gm2', '#38b6ff', rough=.35, Metallic=.3)
put(gear(gm), -1.42, e + .55, .50, 0, 14, -22); put(gear(gm2), -1.62, e - .10, .30, 0, 5, 18); put(bulb(), -.78, e + .62, .42, 0, 18); put(rocket(), 1.42, e + .30, .74, 0, 32); put(wheel(), .20, e + .60, .40, 0, 0, 34)
put(gear(gm2), .82, e + .68, .32, 0, 8, 20); put([bottle('dawa', .16, .5, .8, '#ffd76a', glow=.4)], -.70, e - .72, .80, 0, -12); put(wheel(), 1.45, e - .52, .50, 0, 0, -30); put(gear(gm), .92, e - .62, .40, 0, 10, 24); put(bulb(), .15, e - .62, .40, 0, 200); put(rocket(), -1.38, e - .66, .50, 0, -24)
lights(e, cx); lamp((1.0, -2.2, e + 1.2), 60, (1, .95, .88), 1.2, (.6, 0, e)); lamp((-1.6, -2.0, e - 1.0), 26, (.6, .8, 1), 1.2, (-.8, 0, e - .3))
camera([(0, (0, 0, e), 3.60 * 9 / 16 * 9 / 16, 0, 0, 'hold'), (1, (0, 0, e), 3.60 * 9 / 16 * 9 / 16, 0, 0, 'hold')], fov=30, lift=0, fill=.10)
done()
