"""Optional scale/crop tolerant geometry. Never claims equal dated versions."""
import functools,math
@functools.lru_cache(maxsize=32)
def features(raw):
    import cv2,numpy as np,pymupdf as mu
    if raw.startswith(b'\x89PNG'):fmt='png'
    elif raw.startswith(b'\xff\xd8'):fmt='jpeg'
    elif raw.startswith(b'GIF'):fmt='gif'
    elif raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':fmt='webp'
    elif b'<svg' in raw[:4096].lower():fmt='svg'
    else:raise ValueError('unsupported image')
    with mu.open(stream=raw,filetype=fmt) as doc:
        p=doc[0];factor=640/max(p.rect.width,p.rect.height)
        pix=p.get_pixmap(matrix=mu.Matrix(factor,factor),colorspace=mu.csRGB,alpha=False)
        rgb=np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,3)
    gray=rgb.min(axis=2)
    mask=(gray<200).astype('uint8')
    if mask.sum()<40:raise ValueError('insufficient foreground')
    ys,xs=np.where(mask); x0,x1=max(0,int(xs.min())-5),min(gray.shape[1],int(xs.max())+6)
    y0,y1=max(0,int(ys.min())-5),min(gray.shape[0],int(ys.max())+6)
    gray=np.ascontiguousarray(gray[y0:y1,x0:x1]);h,w=gray.shape
    size=640/max(w,h);gray=cv2.resize(gray,(max(1,round(w*size)),max(1,round(h*size))),interpolation=cv2.INTER_LINEAR)
    h,w=gray.shape
    sift=cv2.SIFT_create(nfeatures=1300,contrastThreshold=.018,edgeThreshold=10)
    kp,des=sift.detectAndCompute(gray,None)
    if des is None or len(kp)<8:return (None,None,(w,h))
    pts=np.array([k.pt for k in kp],dtype=np.float32)
    return pts,des,(w,h)

def compare(a,b):
    import cv2,numpy as np
    A,ad,(aw,ah)=features(a); B,bd,(bw,bh)=features(b)
    if ad is None or bd is None:return {'related':False,'reason':'insufficient_internal_keypoints'}
    bf=cv2.BFMatcher(cv2.NORM_L2)
    def ratio(x,y):
        out={}
        for pair in bf.knnMatch(x,y,k=2):
            if len(pair)==2 and pair[0].distance<.74*pair[1].distance:out[pair[0].queryIdx]=pair[0].trainIdx
        return out
    ab=ratio(ad,bd);ba=ratio(bd,ad)
    pairs=[(x,y) for x,y in ab.items() if ba.get(y)==x]
    if len(pairs)<8:return {'related':False,'reciprocal_keypoints':len(pairs),'reason':'too_few_reciprocal_keypoints'}
    apts=np.float32([A[x] for x,y in pairs]);bpts=np.float32([B[y] for x,y in pairs])
    M,mask=cv2.estimateAffinePartial2D(apts,bpts,method=cv2.RANSAC,ransacReprojThreshold=5,maxIters=2000,confidence=.995,refineIters=10)
    if M is None or mask is None:return {'related':False,'reciprocal_keypoints':len(pairs),'reason':'no_consistent_geometry'}
    good=mask.ravel().astype(bool);na=int(good.sum());fraction=na/len(pairs)
    def coverage(p,w,h):
        v=p[good]
        if len(v)<2:return (0,0,0)
        spanx=float(np.ptp(v[:,0]))/w;spany=float(np.ptp(v[:,1]))/h
        inside=int(((v[:,0]>.16*w)&(v[:,0]<.84*w)&(v[:,1]>.16*h)&(v[:,1]<.84*h)).sum())
        return spanx,spany,inside
    ax,ay,ai=coverage(apts,aw,ah);bx,by,bi=coverage(bpts,bw,bh)
    angle=abs(math.degrees(math.atan2(M[1,0],M[0,0])));scale=math.hypot(M[0,0],M[1,0])
    related=na>=14 and fraction>=.62 and min(ax,ay,bx,by)>=.35 and min(ai,bi)>=6 and angle<=12 and .45<=scale<=2.2
    return {'related':bool(related),'reciprocal_keypoints':len(pairs),'consistent_keypoints':na,'inlier_fraction':round(fraction,3),'spans':[round(ax,3),round(ay,3),round(bx,3),round(by,3)],'interior_keypoints':min(ai,bi),'angle':round(angle,2),'scale':round(scale,3),'state':'geometric_family_support_not_equal_version' if related else 'geometry_inconclusive'}
