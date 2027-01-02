import subprocess, sys, numpy as np
from pathlib import Path
from PIL import Image
def small(f):
    b = subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=54:96:flags=area,format=gray','-f','rawvideo','-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,np.uint8).reshape(-1,96,54).astype(int)
def show(name,x,a=0):
    k=(x<9).mean((1,2)); med=np.array([np.median(k[max(0,i-6):i+7]) for i in range(len(x))])
    print(name,len(x),'frames, flagged',[i+a for i in range(len(x)) if k[i]-med[i]>.04])
    for c in (686,710):
        r=[i for i in range(c-4,c+5) if 0<=i-a<len(x)]
        if r: print(' ',' '.join(f'{i}:{k[i-a]:.3f}' for i in r))
def grab(f,idx,out,w=432):
    e='+'.join(f'eq(n,{i})' for i in idx)
    Path('sheets').mkdir(exist_ok=True); h=w*16//9
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f"select='{e}',scale={w}:{h},format=rgb24",'-fps_mode','passthrough','-f','rawvideo','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(b,np.uint8).reshape(-1,h,w,3); Image.fromarray(np.concatenate(list(x),1)).save(f'sheets/{out}.jpg',quality=88)
if sys.argv[1]=='--part':
    a=int(sys.argv[3].split('-')[0]); show('redrawn '+sys.argv[3],small(sys.argv[2]),a); grab(sys.argv[2],range(5),'redrawn_'+sys.argv[3])
else:
    for n,f in (('hd',sys.argv[1]),('preview',sys.argv[2])):
        show(n,small(f))
        for c in (686,710): grab(f,range(c-2,c+3),f'{n}_{c}')
