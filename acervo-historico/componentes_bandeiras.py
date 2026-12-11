"""Reusable geometric flag components; historical identity is supplied separately."""
import math
def rect(x,y,w,h,color):
    return dict(type="rect",x=x,y=y,width=w,height=h,fill=color)
def bands(w,h,colors,vertical=False):
    if not colors: raise ValueError("empty colors")
    n=len(colors)
    return [rect(i*w/n,0,w/n,h,c) if vertical else rect(0,i*h/n,w,h/n,c) for i,c in enumerate(colors)]
def star(x,y,r,color,n=5,inner=.382,angle=-math.pi/2):
    if n<3 or not 0<inner<1 or r<=0: raise ValueError("star")
    return dict(type="polygon",fill=color,points=[[x+ r*(1 if i%2==0 else inner)*math.cos(angle+i*math.pi/n),y+r*(1 if i%2==0 else inner)*math.sin(angle+i*math.pi/n)] for i in range(2*n)])
def disk(x,y,r,color):
    return dict(type="circle",cx=x,cy=y,r=r,fill=color)
def cross(w,h,x,y,t,color):
    return [rect(x-t/2,0,t,h,color),rect(0,y-t/2,w,t,color)]
if __name__=="__main__":
    from renderizar_bandeiras import render
    import xml.etree.ElementTree as ET
    for shapes,count in [(bands(3,2,["#ff0000","#ffffff","#000000"]),3),([star(1.5,1,.5,"#ffffff")],1),(cross(3,2,1,1,.3,"#ffffff"),2),([disk(1.5,1,.6,"#ff0000")],1)]:
        assert len(ET.fromstring(render(dict(size=[3,2],shapes=shapes))))==count
    print("4 component checks passed")
