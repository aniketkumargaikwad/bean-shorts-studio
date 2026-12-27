"""Profile picture, square. Frames: 0 amazed, 1 big smile, 2 big smile with a tilted head, looking at the viewer."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wb_set import *
size(1600, 1600); init(0, 3); e = 1.62; wall(e)
A = lambda p: (lean(p), grip(p, 'R', 0, e, 212), grip(p, 'L', 0, e, -32))
WOW = {'browOuterUp': 1.0, 'browInnerUp': .9, 'eyeWide': .8, 'jawOpen': .45, 'mouthSmile': .7, 'cheekSquint': .2, 'mouthUpperUp': .35}
BIG = {'browOuterUp': .8, 'browInnerUp': .5, 'eyeWide': .35, 'jawOpen': .30, 'mouthSmile': 1.35, 'cheekSquint': .5, 'mouthUpperUp': .7, 'mouthLowerDown': .3}
d = hero(e, 0, [(0, WOW), (1 / 30, BIG), (2 / 30, BIG)], (0, -3.2, e + .02), [A], up=.125, y=.262)
sc.frame_set(1); print('INFO eye', [round(x, 3) for x in d.w('eye.L')], 'wrist', [round(x, 3) for x in d.w('wrist.L')])
lights(e); camera([(0, (0, 0, e - .004), .61 * 9 / 16, 1, 0, 'hold'), (1, (0, 0, e - .004), .61 * 9 / 16, 1, 0, 'hold')], fov=36, lift=0, fill=.16)
done()
