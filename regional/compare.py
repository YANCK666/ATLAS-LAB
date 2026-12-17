"""Compare foreground masks independently from the field. No OCR or dating."""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image

def masks(path):
    im=Image.open(path).convert('RGBA')
    r,g,b,a=np.asarray(im,dtype=int).transpose(2,0,1)
    return {key:mask&(a>128) for key,mask in {
        'blue':(b>140)&(b-r>55)&(g>90),
        'white':(np.minimum(np.minimum(r,g),b)>205),
        'navy':(b>80)&(b-r>45)&(g<105),
        'red':(r>90)&(g<120)&(b<100)&(r-g>55)&(r-b>55),
        'indigo':(b-r>40)&(b-g>30)&(r<135)&(g<105)
    }.items()}

def normalize(mask):
    im=Image.fromarray(mask.astype('uint8')*255)
    if not im.getbbox():return np.zeros((96,72),bool)
    return np.array(im.crop(im.getbbox()).resize((72,96)))>110

def compare(ref,target,pattern):
    data=masks(target)
    h,w=data['white'].shape
    y,x=np.mgrid[:h,:w]
    dist=np.hypot(y-h/2,x-w/2)/h
    sides=(abs(x-w/2)>.34*w)&(abs(x-w/2)<.44*w)
    areas=[sides&(abs(y/h-pos)<.13) for pos in (.25,.75)]
    field=[bool(data[k][area].mean()>.8) for k,area in zip(pattern['field'],areas)]
    ring=data[pattern['ring']]
    angles=np.arange(72)*np.pi/36
    radii=np.linspace(.28,.47,32)[:,None]*min(w,h)
    coverage=ring[(h/2+radii*np.sin(angles)).astype(int),(w/2+radii*np.cos(angles)).astype(int)].mean(axis=1).max()
    base=normalize(masks(ref)['indigo'])
    ink=normalize(data[pattern['ink']]&(dist<.36))
    def dice(a,b):return round(float(2*(a&b).sum()/max(1,a.sum()+b.sum())),3)
    return dict(field=field,ring=bool(coverage>.8),disc=bool(data['white'][dist<.3].mean()>.5),
                upper=dice(base[:70],ink[:70]),lower=dice(base[70:],ink[70:]))

if __name__=='__main__':
    profile=json.loads(Path(__file__).with_name('patterns.json').read_text())['EG-C']['variants'][1]
    for path in sys.argv[2:]:print(path,compare(sys.argv[1],path,profile))
