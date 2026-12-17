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

def color(pixel):
    a,r,g,b = pixel.to_bytes(4,'big')
    hi,lo = max(r,g,b),min(r,g,b)
    if a < 128: return '-'
    if hi < 55: return 'preto'
    if hi-lo < 32: return 'branco' if hi>213 else 'cinza'
    if r == hi:
        if g>r*.64 and b<g*.67: return 'amarelo'
        return 'roxo' if b>g*1.35 and b>r*.6 else 'vermelho'
    return 'verde' if g==hi else 'azul'

def extract(raw):
    doc = ET.fromstring(raw)
    labels = ' '.join(''.join(x.itertext()).strip() for x in doc.iter()
                      if x.tag.split('}')[-1] in ('title','desc','text'))[:500]
    handle = load(raw,len(raw),None)
    if not handle: raise ValueError('SVG')
    pixels = (c.c_uint32*9600)()
    image = surface(pixels,0,120,80,480)
    ctx = create(image)
    try:
        if not render(handle,ctx,(c.c_double*4)(0,0,120,80),None): raise ValueError('render')
        flush(image)
        grid = list(map(color,pixels))
    finally:
        destroy(ctx)
        free(image)
        release(handle)
    colors = [k for k,n in Counter(grid).most_common() if k!='-' and n>=48]
    samples = [[grid[120*y+x] for x in (24,60,95)] for y in (15,40,64)]
    return dict(colors=colors,samples=samples,labels=labels)

root = Path("acervo-historico/graficos/historicos")
index = json.loads((root/"index-temporal.json").read_text())
profiles = {}
for name, asset in index.items():
    file = asset["file"]
    if not re.fullmatch(r"[a-f0-9]{64}\.svg",file) or asset["temporal_status"]=="excluded_non_symbol":
        continue
    if not re.search(r'flag|banner|coat of arms|standard|emblem|seal',name,re.I):
        continue
    raw = (root/file).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=file[:-4]: raise ValueError(file)
    profiles[name] = dict(file=file,**extract(raw))
Path("core/dual-profiles.json").write_text(json.dumps(profiles,ensure_ascii=False,indent=1))
print(len(profiles))
