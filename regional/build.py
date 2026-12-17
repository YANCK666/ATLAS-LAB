"""Run at repository root using Python 3 and librsvg 2.46+. No network."""
import ctypes as c
import json, re, hashlib
from pathlib import Path
from collections import Counter
from xml.etree import ElementTree as ET

def bind(lib, name, result, *args):
    fn = getattr(c.CDLL(lib), name)
    fn.argtypes, fn.restype = args, result
    return fn

ptr, integer = c.c_void_p, c.c_int
rsvg, cairo = 'librsvg-2.so.2', 'libcairo.so.2'
load = bind(rsvg,'rsvg_handle_new_from_data',ptr,c.c_char_p,c.c_size_t,ptr)
render = bind(rsvg,'rsvg_handle_render_document',integer,ptr,ptr,ptr,ptr)
release = bind(rsvg,'g_object_unref',None,ptr)
surface = bind(cairo,'cairo_image_surface_create_for_data',ptr,ptr,integer,integer,integer,integer)
create = bind(cairo,'cairo_create',ptr,ptr)
destroy = bind(cairo,'cairo_destroy',None,ptr)
flush = bind(cairo,'cairo_surface_flush',None,ptr)
free = bind(cairo,'cairo_surface_destroy',None,ptr)
import base64,io,zipfile,sys
from PIL import Image
root=Path(__file__).parent
def save(name,data):
    (root/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def thumb(raw):
    if raw.startswith((b'\x89PNG',b'\xff\xd8',b'GIF',b'RIFF')):
        im=Image.open(io.BytesIO(raw)).convert('RGBA')
        im.thumbnail((180,120))
    else:
        doc=ET.fromstring(raw)
        vb=doc.get('viewBox','').replace(',',' ').split()
        if vb:w,h=map(float,vb[-2:])
        else:w,h=[float(re.match(r'[\d.]+',doc.get(k)).group()) for k in ('width','height')]
        scale=min(180/w,120/h)
        w,h=max(1,round(w*scale)),max(1,round(h*scale))
        pixels=(c.c_uint32*(w*h))()
        handle=load(raw,len(raw),None)
        if not handle:raise ValueError('SVG')
        image=surface(pixels,0,w,h,4*w)
        ctx=create(image)
        try:
            if not render(handle,ctx,(c.c_double*4)(0,0,w,h),None):raise ValueError('render')
            flush(image)
            im=Image.frombytes('RGBA',(w,h),bytes(pixels),'raw','BGRa')
        finally:
            destroy(ctx);free(image);release(handle)
    if not im.getbbox():raise ValueError('empty')
    out=io.BytesIO()
    im.save(out,'WEBP',quality=88)
    return base64.b64encode(out.getvalue()).decode()
a,iso=[json.load(open(path,encoding='utf8')) for path in sys.argv[1:3]]
z=zipfile.ZipFile(sys.argv[3])
prefix=z.namelist()[0]
sha='eaa2517171af760f07ec107513820d3d3d08b341'
if sha not in prefix:raise ValueError('archive')
(root/'LICENSES.txt').write_text(a['licenca_iso']+'\n'+z.read(prefix+'LICENSE').decode())
flags={}
for _,key,name,level,code,local,other,url,same,duplicate,native in a['divisoes']:
    if local or not url:continue
    kind=iso[code[:2]][code]['type']
    rec=flags[key]=dict(code=code,url=url,name=other,type=kind)
    try:preview=thumb(z.read(prefix+url.split('/'+sha+'/')[1]))
    except Exception as err:
        print(key,err)
        continue
    if same and not duplicate and kind.lower() in level.lower().split('|'):
        rec['preview']=preview
counts=Counter(x.get("preview") for x in flags.values())
for row in flags.values():
    if "preview" in row and counts[row["preview"]]>1:
        del row["preview"]
        row["shared"]=True
for i in range(4):
    save(f'flags{i}.json',{k:v for k,v in flags.items() if ord(v['code'][0])%4==i})
print(len(flags),sum('preview' in x for x in flags.values()))
for i in range(8):
    save(f'portals{i}.json',{k:[r[:4] for r in rows if re.match('^https?://',r[2])] for k,rows in a['portais'].items() if ord(k[0])%8==i})
