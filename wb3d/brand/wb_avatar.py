"""Profile picture, square. Frames: 0 amazed, 1 big smile."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wb_set import *
size(1600, 1600); init(0, 3); e = 1.62; wall(e)
A = lambda p: (lean(p), grip(p, 'R', 0, e, 214), grip(p, 'L', 0, e, -34))
hero(e, 0, [(0, {**WONDER, 'mouthSmile': .55, 'cheekSquint': .3, 'jawOpen': .22}), (1 / 30, {**JOY, 'eyeWide': .3})], (.25, -3, e + .25), [A])
lights(e); camera([(0, (0, 0, e - .005), .98 * 9 / 16, 2, 0, 'hold'), (1, (0, 0, e - .005), .98 * 9 / 16, 2, 0, 'hold')], fov=24, lift=0, fill=.25)
done()
