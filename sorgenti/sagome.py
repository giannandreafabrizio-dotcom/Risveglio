from rembg import remove,new_session
from PIL import Image,ImageFilter,ImageChops
import numpy as np
import cv2
s=new_session('isnet-general-use'); s2=new_session('u2net')
def piena(im,buchi=True):
    a=np.maximum(np.array(remove(im,session=s,only_mask=True)),np.array(remove(im,session=s2,only_mask=True)))
    b=(a>90).astype('uint8')*255; b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
    c,_=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    c,h=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); o=np.zeros_like(b)
    for i,k in enumerate(c):
        A=cv2.contourArea(k)
        if h[0][i][3]<0 and A>900: cv2.drawContours(o,[k],-1,255,-1)
    for i,k in enumerate(c):
        if buchi and h[0][i][3]>=0 and cv2.contourArea(k)>2500 and np.array(im.convert('L'))[cv2.drawContours(np.zeros_like(b),[k],-1,1,-1)>0].mean()<30: cv2.drawContours(o,[k],-1,0,-1)
    return Image.fromarray(o)
E=dict(pia=([358,204,401,203],'#B57CFF'),esp=([341,267,376,268],'#4FD8FF'),mar=([455,297,497,297],'#3DF5A0'),bas=([354,229,399,228],'#FFB845'),vet=([357,283,398,282],'#FF4D55'))
L=[]
for k,(e,c) in E.items():
    im=Image.open(k+'.jpg').resize((756,1344)); m=piena(im,k!='vet'); m.save(k+'-m.png')
    C=np.array([int(c[i:i+2],16) for i in(1,3,5)],float); M=np.array(m.filter(ImageFilter.GaussianBlur(1)),float)/255
    g=np.array(m.filter(ImageFilter.GaussianBlur(38)),float)/255; r=np.array(m.filter(ImageFilter.GaussianBlur(5)),float)/255
    y,x=np.mgrid[0:1344,0:756]; fade=np.clip((1250-y)/500,0,1)
    a=(g*.55*(1-M)+(r*(1-M))*.75)*(.35+.65*fade)
    out=a[...,None]*C + (np.array(im,float)*.05)*M[...,None]
    for ex,ey in((e[0],e[1]),(e[2],e[3])):
        d=((x-ex)**2+((y-ey)*1.6)**2); out+= (np.exp(-d/50)*1.5+np.exp(-d/900)*.5)[...,None]*C + np.exp(-d/22)[...,None]*160
    o=Image.fromarray(np.clip(out,0,255).astype('uint8')); o=o.crop((0,60,756,900)); o.save(k+'-ombra.jpg',quality=80); L.append(o)
c=Image.new('RGB',(756*5,840)); [c.paste(o,(i*756,0)) for i,o in enumerate(L)]; c.resize((1890,420)).save('ombre.png')
