"""Independent geometric flag renderer. Input is documented design facts, not third-party artwork."""
import math
import xml.etree.ElementTree as ET
def render(spec):
    w,h=spec["size"]
    if not all(isinstance(v,(int,float)) and math.isfinite(v) and 0<v<=10000 for v in (w,h)): raise ValueError("size")
    root=ET.Element("svg",{"xmlns":"http://www.w3.org/2000/svg","viewBox":f"0 0 {w} {h}"})
    for shape in spec["shapes"]:
        tag=shape["type"]
        fields={"rect":("x","y","width","height"),"circle":("cx","cy","r"),"polygon":("points",)}[tag]
        fill=shape["fill"]
        if not isinstance(fill,str) or len(fill)!=7 or fill[0]!="#" or any(c not in "0123456789abcdefABCDEF" for c in fill[1:]): raise ValueError("color")
        attrs={"fill":fill}
        for k in fields:
            v=shape[k]
            if k=="points":
                if len(v)<3 or any(len(p)!=2 or any(not isinstance(n,(int,float)) or not math.isfinite(n) for n in p) for p in v): raise ValueError("points")
                attrs[k]=" ".join(f"{x},{y}" for x,y in v)
            else:
                if not isinstance(v,(int,float)) or not math.isfinite(v): raise ValueError(k)
                attrs[k]=str(v)
        ET.SubElement(root,tag,attrs)
    return ET.tostring(root,encoding="unicode")
if __name__=="__main__":
    import unittest
    class Tests(unittest.TestCase):
        def test_geometry(self):
            s=render({"size":[3,2],"shapes":[{"type":"rect","x":0,"y":0,"width":3,"height":2,"fill":"#ffffff"},{"type":"circle","cx":1.5,"cy":1,"r":0.6,"fill":"#bc002d"}]})
            self.assertEqual(len(ET.fromstring(s)),2)
        def test_invalid(self):
            with self.assertRaises(ValueError): render({"size":[0,2],"shapes":[]})
    unittest.main()
