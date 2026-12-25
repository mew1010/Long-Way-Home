# Taranmış CC0 dokulardan (ambientCG, Poly Haven) oyun atlaslarını üretir. Kullanım: python3 assets.py <kaynak dizin>
import sys,math,random,numpy as np
from PIL import Image
from scipy import ndimage as nd
S=sys.argv[1]+'/tx/';random.seed(3)
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
op=lambda n,m='RGB':Image.open(S+n).convert(m)
# 1) yüzey dizisi: her katman ortalaması .22'ye getirilir, asıl renk oyundan gelir
L=[('Grass004_Color','Grass004_Displacement',1),('leafy_grass_diff','leafy_grass_disp',1),('cliff_side_diff','cliff_side_disp',.75),('rock_face_03_diff','rock_face_03_disp',.8),('Asphalt015_Color','Asphalt015_Displacement',.6),('grass_path_2_diff','grass_path_2_disp',.8),('gravel_floor_diff','gravel_floor_disp',.7),('Plaster001_Color','Plaster001_Displacement',.6),('RoofingTiles006_Color','RoofingTiles006_Displacement',.7)]
N=512;C=Image.new('RGB',(N,N*len(L)));H=Image.new('L',(N,N*len(L)))
for i,(c,h,sat) in enumerate(L):
    a=lin(np.asarray(op(c+'.jpg').resize((N,N),Image.LANCZOS))/255.);m=a.mean((0,1));g=a.mean(2,keepdims=True)
    a=a/(m*sat+m.mean()*(1-sat));a=g/g.mean()*(1-sat)+a*sat;a=a/a.mean((0,1))*.22;C.paste(Image.fromarray(np.uint8(np.clip(srgb(a),0,1)*255)),(0,i*N))
    d=np.asarray(op(h+'.jpg','L').resize((N,N),Image.LANCZOS),float);lo,hi=np.percentile(d,1),np.percentile(d,99);H.paste(Image.fromarray(np.uint8(np.clip((d-lo)/(hi-lo+1e-6),0,1)*255)),(0,i*N))
C.save('img/surf.jpg',quality=86);H.save('img/surfh.jpg',quality=80)
# 2) bitki atlası 4x2 göz: yaprak, köknar, çim, palmiye / sonbahar, yerdeki yaprak, kabuk, kuru ot
def rgba(n):
    a=op(n+'_Color.jpg').convert('RGBA');a.putalpha(op(n+'_Opacity.jpg','L'));return a
def parts(im,minpx=1500): # bağlı parçaları kes
    a=np.asarray(im);lb,n=nd.label(a[...,3]>110);o=[]
    for s in nd.find_objects(lb):
        h=s[0].stop-s[0].start;w=s[1].stop-s[1].start
        if h*w>minpx*4 and min(h,w)>30:o.append(im.crop((s[1].start,s[0].start,s[1].stop,s[0].stop)))
    return o
def tone(im,k,white=True):
    a=np.asarray(im).astype(float).copy()
    if white:
        m=a[...,3]>128;l=lin(a[...,:3]/255);mm=l[m].mean(0);l=l/mm*.5;l=l*.55+l.mean(2,keepdims=True)*.45;a[...,:3]=np.clip(srgb(l),0,1)*255
    a[...,:3]=np.clip(a[...,:3]*k,0,255);return Image.fromarray(np.uint8(a))
def put(cell,p,x,y,ang,size,piv=(.5,1.)): # piv: parçanın sap ucu
    w,h=p.size;s=size/max(w,h);p=p.resize((max(1,int(w*s)),max(1,int(h*s))),Image.LANCZOS);w,h=p.size;D=int(2.2*max(w,h));q=Image.new('RGBA',(D,D));q.paste(p,(int(D/2-w*piv[0]),int(D/2-h*piv[1])));q=q.rotate(ang,Image.BICUBIC);cell.alpha_composite(q,(int(x-D/2)+B,int(y-D/2)+B))
B=300
def cell(f):
    c=Image.new('RGBA',(512+2*B,512+2*B));f(c);return c.crop((B,B,B+512,B+512))
from PIL import ImageDraw
def twig(c,x,y,a,l,w,leaf,sz,rec=1,k=1.,col=(92,74,56,255)): # a derece, 0 yukarı
    d=ImageDraw.Draw(c);X,Y=x,y;n=max(3,int(l/16));pts=[(x,y)];ang=a
    for i in range(n):
        ang+=random.uniform(-9,9);X+=math.sin(math.radians(ang))*l/n;Y-=math.cos(math.radians(ang))*l/n;pts.append((X,Y))
    d.line([(p[0]+B,p[1]+B) for p in pts],fill=col,width=w)
    for i,(px,py) in enumerate(pts[1:]):
        if rec and i%2==0 and i<n-1:
            for s in(1,-1):twig(c,px,py,ang+s*random.uniform(32,62),l*(.62-.3*i/n)*random.uniform(.8,1.1),max(1,w-2),leaf,sz,rec-1,k)
        if not rec or i>n*.5:
            for s in(1,-1):put(c,tone(random.choice(leaf),random.uniform(.62,1.12)*k,False),px,py,-(ang+s*random.uniform(20,85)),sz*random.uniform(.75,1.15))
    put(c,tone(random.choice(leaf),k,False),X,Y,-ang,sz)
gl=[tone(p,1) for n in('LeafSet014','LeafSet024') for p in parts(rgba(n))]
mp=[p.rotate(90,expand=True) for p in parts(rgba('LeafSet028'))];mp=[p for p in mp if np.asarray(p)[...,:3][np.asarray(p)[...,3]>128].mean()>75]
def broad(c):
    for a in(-58,58,-28,28,0):twig(c,256,505,a,222 if abs(a)<50 else 170,4,gl,46)
def autumn(c):
    for a in(-58,58,-28,28,0):twig(c,256,505,a,222 if abs(a)<50 else 170,4,mp,54)
fir=[tone(p,1) for p in parts(rgba('LeafSet019'),6000)];print('köknar',[p.size for p in fir],'yaprak',len(gl),len(mp))
def pine(c): # kaynak dal sağa bakar: sap yönünü üste al, iri dala yan dallar ekle
    q=[p.rotate(-90,expand=True) for p in fir] # sap yukarıda
    d=ImageDraw.Draw(c);d.line((256+B,B,256+B,480+B),fill=(84,66,50,255),width=7)
    for i in range(7):
        for s in(1,-1):put(c,tone(random.choice(q),random.uniform(.7,1.05),False),256,14+i*58,s*random.uniform(46,62),255*(1-i/11),(.5,0.))
    put(c,q[-1],256,190,0,315,(.5,0.))
bl=[tone(p,1) for p in parts(rgba('Foliage001'),800)];sd=[p for p in parts(rgba('Foliage002'),800) if p.size[1]>600]
def grass(c):
    for i in range(95):
        x=random.uniform(60,452);put(c,tone(random.choice(bl),random.uniform(.55,1.1),False),x,512,-(x-256)*.11+random.uniform(-13,13),random.uniform(190,450)*(1-abs(x-256)/420))
def dry(c):
    for i in range(34):
        x=random.uniform(110,400);put(c,tone(random.choice(bl),random.uniform(.6,1),False),x,512,-(x-256)*.13+random.uniform(-14,14),random.uniform(140,300))
    for i in range(15):
        x=random.uniform(110,400);put(c,tone(random.choice(sd),random.uniform(.9,1.5),False),x,512,-(x-256)*.13+random.uniform(-10,10),random.uniform(340,500))
def palm(c):
    d=ImageDraw.Draw(c)
    for i in range(60):
        t=i/59
        for s in(1,-1):put(c,tone(random.choice(bl[:7]),random.uniform(.6,1.1),False),256,6+t*420,s*(62-34*t)+180,(math.sin(min(1,(i+9)/22)*1.57)*(1-.62*t))*235,(.5,1.))
    d.line((256+B,B,256+B,470+B),fill=(170,170,130,255),width=8)
def ground(c):
    for i in range(420):
        r=230*random.random()**.75;t=random.uniform(0,6.283);put(c,tone(random.choice(mp),random.uniform(.45,1.05),False),256+r*math.cos(t),256+r*math.sin(t),random.uniform(0,360),random.uniform(26,46),(.5,.5))
def bark(c):c.paste(tone(op('Bark001_Color.jpg').resize((512,512)).convert('RGBA'),1),(B,B))
cs=[cell(f) for f in(broad,pine,grass,palm,autumn,ground,bark,dry)]
A=np.zeros((1024,2048,4),np.uint8)
for i,c in enumerate(cs):
    a=np.asarray(c).astype(float).copy();x=np.concatenate([a[...,:3]*a[...,3:]/255,a[...,3:]],2);acc=np.zeros_like(x) # renk kenardan taşırılır (mip halesi olmasın)
    for rad in(2,6,18,60):
        im=np.stack([nd.uniform_filter(x[...,k],2*rad+1) for k in range(4)],2);need=acc[...,3:]<8;acc=np.where(need,im,acc)
    fill=acc[...,:3]/np.maximum(acc[...,3:],1e-3)*255;al=a[...,3:]/255;out=a[...,:3]*(al>.5)+np.clip(fill,0,255)*(al<=.5)
    if i!=6:a[:3,:,3]=a[-1:,:,3]=0;a[:,:3,3]=a[:,-3:,3]=0
    A[(i//4)*512:(i//4+1)*512,(i%4)*512:(i%4+1)*512]=np.concatenate([out,a[...,3:]],2)
Image.fromarray(A[...,:3]).save('img/leafc.jpg',quality=84);Image.fromarray(A[...,3]).save('img/leafa.png',optimize=True)
# 3) yol kenarı yaprak şeridi
r=Image.new('RGBA',(1024+2*B,512+2*B)) # 1024x512 = 5.2x2.6 m
for i in range(2600):
    x=random.uniform(0,1024);k=.035+min(1,max(0,(x-330)/230))**2*(1-.75*max(0,(x-720)/304))
    if random.random()>k*.9:continue
    p=tone(random.choice(mp),random.uniform(.45,1.05),False);y=random.uniform(0,512);a=random.uniform(0,360);s=random.uniform(17,33)
    for yy in(y-512,y,y+512):
        if -40<yy<552:put(r,p,x,yy,a,s,(.5,.5))
r=np.asarray(r.crop((B,B,B+1024,B+512))).copy();r[:,:4,3]=r[:,-4:,3]=0
_,ix=nd.distance_transform_edt(r[...,3]<128,return_indices=True);r[...,:3]=r[ix[0],ix[1],:3];Image.fromarray(r).save('img/litter.webp',quality=82,exact=True)
prev=Image.new('RGB',(2048,1024),'#7a8a94');im=Image.fromarray(A);prev.paste(im,(0,0),im);prev.resize((1536,768)).save(sys.argv[1]+'/atlas.png')
