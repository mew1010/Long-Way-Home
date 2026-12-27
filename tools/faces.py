# Yordamsal yüz atlası: python3 tools/faces.py -> img/face.webp (4x4 göz, her biri 512). Fotoğraf yok, kimseye benzetilmedi.
# Göz ölçüsü mm: X -100..100, Y -100..100 (Y=0 -> baş yüksekliği 1,62 m). Alfa: yüz ortasında 1, kenarda köşe rengine erir.
# Sıra ve ten rengi js/people.js içindeki KINDS.face / skin ile aynı olmalı.
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G
N=1024; K=N/200
yy,xx=np.mgrid[0:N,0:N]; X=(xx+.5)/K-100; Y=100-(yy+.5)/K
gs=lambda d,s:np.exp(-(d/s)**2)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
lin=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def noise(r,s): n=G(r.standard_normal((N,N)),s*K,mode='wrap'); return n/n.std()
def strokes(L,blur=.6):   # L: [(noktalar mm, kalınlık mm, koyuluk)]
    im=Image.new('L',(N,N),0); d=ImageDraw.Draw(im)
    for p,w,a in L: d.line([((x+100)*K,(100-y)*K) for x,y in p],fill=int(255*a),width=max(1,round(w*K)),joint='curve')
    return np.asarray(im.filter(ImageFilter.GaussianBlur(blur)),float)/255
def face(i,skin,sex,age,hair,iris,beard=0,brow=1.,lid=1.,lipw=1.,lipc=None,kid=0):
    r=np.random.default_rng(40+i); f=sex=='f'; S=lin(skin); H=lin(hair); A=np.abs(X); img=np.ones((N,N,3))*S
    def mul(m,c): nonlocal img; img=img*(1-m[...,None]*(1-np.array(c)))
    def over(m,c): nonlocal img; img=img*(1-m[...,None])+np.asarray(c)*m[...,None]
    old=max(0,(age-30)/45)
    img*=(1+.012*noise(r,9)+.01*noise(r,2.2))[...,None]; img*=1+.007*noise(r,7)[...,None]*np.array([0,1,1.4])
    pore=noise(r,.28); img*=(1+(.013+.01*old)*pore*(gs(A-25,28)*gs(Y+5,45)+.35))[...,None]
    # kızarıklık, alın, göz altı, gölge
    mul(.5*gs(A-41,17)*gs(Y+6,17)*(1.25 if kid or f else .8),[.98,.8,.78]); mul(.45*gs(X,11)*gs(Y+7,9),[.98,.82,.79]); mul(.3*gs(X,20)*gs(Y+78,12),[1,.88,.86])
    mul(gs(A-29,15)*gs(Y-10,5.5)*(.22+.35*old),[.8,.7,.72]); mul(gs(A-31,20)*gs(Y-29,11)*.42,[.84,.72,.68]); mul(gs(A-15,5)*gs(Y-27,11)*.4,[.78,.64,.6])
    mul(gs(A-13,3.5)*gs(Y-8,16)*.22,[.82,.7,.66]); mul(gs(A-17.5,1.8)*gs(Y+8,6)*.5,[.7,.54,.5]); mul(gs(X,13)*gs(Y+18,3)*.4,[.72,.56,.52])
    mul(gs(X,13)*gs(Y+57,4)*.32,[.75,.62,.58]); mul(gs(X,2.6)*gs(Y+27,7)*.2,[.8,.68,.66]); over(gs(X,3.2)*gs(Y-8,18)*.12,[1,.95,.88]); over(gs(X-1,3.5)*gs(Y+4,3.5)*.14,[1,.95,.9])
    # kırışıklık: koyu çizgi + altında açık sırt
    if age>34:
        W=[]; a=min(1,old*1.1)
        for y0 in(62,69,77): W.append(([(x,y0+2.2*np.cos(x/17+y0)+r.normal(0,.15)) for x in np.linspace(-34+r.random()*8,32-r.random()*8,16)],.8,.5*a))
        for s in(1,-1):
            W.append(([(s*x,y) for x,y in((18,-7),(23,-14),(28,-24),(31,-34),(32,-41))],1.2,.42+.4*a))
            for q in range(4): W.append(([(s*48,24-q*3.2),(s*53,25.5-q*4.6),(s*(57+r.random()*3),27-q*6.5)],.6,.55*a))
            W.append(([(s*x,y) for x,y in((19,13),(26,9.5),(34,9),(42,12))],.9,.6*a)); W.append(([(s*x,y) for x,y in((4,36),(4.8,43),(4,50))],.8,.4*a))
            if age>55: W+= [([(s*27,-45),(s*30,-53),(s*31,-62)],1,.6*a)]+[([(s*x,-31),(s*x*1.05,-37)],.5,.45*a) for x in(4,9,14,19)]
        w=strokes(W,4.5); mul(w*.7,[.66,.5,.45]); over(np.roll(w,int(1.1*K),0)*.13,[1,.92,.85])
        if age>60: mul((noise(r,1.6)>2.1)*gs(A-45,22)*.22,[.75,.6,.5]); img[:]=G(img,(.8,.8,0))
    # sakal gölgesi ve kılı
    bm=np.zeros_like(X)
    if not f and not kid:
        lipz=gs(X/27,1)**.5*gs(Y+42.5,9.5); jaw=np.maximum(sm(-28,-46,Y-.55*np.maximum(0,A-38)+.0*A),gs(Y+24,8)*sm(36,24,A)*sm(-16,-20,Y)); cheek=sm(-15,-50,Y+(A-60)*-1.0)*sm(30,50,A)
        bm=np.clip(np.maximum(jaw,cheek),0,1)*(1-np.clip(1.35*lipz,0,1)); mul(bm*(.34+.12*beard),np.clip(.62+.35*H+[0,.01,.05],0,1))
        L=[]; n=int(5200+9500*beard); px,py=r.uniform(-66,66,n),r.uniform(-98,-8,n); ii=np.clip(((100-py)*K).astype(int),0,N-1),np.clip(((px+100)*K).astype(int),0,N-1); keep=bm[ii]*(1-.5*(beard==0))>r.random(n)
        for x,y in zip(px[keep],py[keep]): l=(.9+r.random()*.8)*(1+2.6*beard); a=x/60+r.normal(0,.35); L.append(([(x,y),(x+np.sin(a)*l,y-np.cos(a)*l)],.28,.45+.5*r.random()))
        over(strokes(L,.7)*(.42+.5*beard),H*.85); 
    # kaşlar
    for s in(1,-1):
        L=[]; base=[]
        for _ in range(int(330*brow*(.75 if f else 1.1))):
            t=r.random(); x=13+37*t; th=(2.1 if f else 3.3)*(1-.72*t**2)*(.65+.35*sm(0,.12,t))*brow**.5; y=44.5+(5.2 if f else 3.6)*np.sin(min(t/.68,1)*1.57)-sm(.62,1,t)*(6.2 if f else 5)+r.uniform(-1,1)*th+(s*.4)
            a=np.interp(t,[0,.25,.7,1],[1.25,.6,.1,-.35])+r.normal(0,.16); l=r.uniform(3,5.5)*(1-.35*t)*(.8 if f else 1); L.append(([(s*x,y),(s*(x+np.cos(a)*l*.5),y+np.sin(a)*l*.55),(s*(x+np.cos(a-.25)*l),y+np.sin(a-.25)*l*.95)],.34,.5+.4*r.random()))
        m=strokes(L,.8); over(G(m,1.3*K)*.4,H); over(m*.85,H*.9)
    # gözler
    for s in(1,-1):
        t=(X*s-31)/15.2; u=np.clip(t,-1,1); e=(1-np.abs(u)**2.3); up=23.2+u*.9+6.1*lid*(1-np.abs(u+.12)**2.1*.98)*(e>0)*e**.35; lo=23.2+u*.9-4.6*(1-np.abs(u-.12)**2.2)*e**.35
        ins=(np.abs(t)<1)*np.clip((up-Y)*2.2,0,1)*np.clip((Y-lo)*2.2,0,1); ins=G(ins,1)
        cx,cy=31.*s,24.1; R=np.hypot(X-cx,Y-cy); th=np.arctan2(Y-cy,X-cx); ir=5.75+.35*kid
        mul(gs(t,1.0)*gs(Y-up-2.4,2.6)*.3,[.8,.64,.6])
        W=np.ones((N,N,3))*np.array([.86,.83,.8]); W*=(1-.3*sm(.45,1,np.abs(t)))[...,None]; W=W*(1-(.3*sm(-.72,-1,t))[...,None]*(1-np.array([1,.6,.58])))
        fib=G(r.standard_normal((1,720)),(0,1.2),mode='wrap')[0]; fib/=fib.std(); fb=fib[((th+np.pi)/(2*np.pi)*719).astype(int)]
        I=lin(iris)*(.88+.16*fb+.3*gs(R-3.1,1.0)+.38*sm(1,-4,Y-cy))[...,None]; I=I*(1-.72*sm(ir-1.3,ir,R))[...,None]; I=I*sm(2.15,2.65,R)[...,None]+.02
        im=sm(ir+.35,ir-.35,R)[...,None]; W=W*(1-im)+I*im; W*=(1-.55*np.clip(gs(up-Y,3.0),0,1))[...,None]
        hl=sm(1.25,.75,np.hypot(X-cx+1.9,(Y-cy-2.2))); W=W*(1-.92*hl[...,None])+.95*hl[...,None]; hl=sm(1.5,.3,np.hypot(X-cx-2.3,(Y-cy+2.6)))*.16; W+=hl[...,None]
        img=img*(1-ins[...,None])+np.clip(W,0,1)*ins[...,None]
        over(gs(t+.97,.055)*gs(Y-22.5,1.4)*.6,[.72,.42,.38]); over(gs(Y-lo+.35,.55)*(np.abs(t)<.92)*.4,np.clip(S*[1.08,.92,.88],0,1))
        dk=np.array([.1,.06,.045]) if not old>.7 else np.array([.24,.17,.14])
        lw=(.55+.45*sm(-1,.7,t))*(1.05 if f else .8); over(np.clip(gs(Y-up,lw)*(np.abs(t)<.99)*(.92 if f else .8),0,1),dk)
        cr=up+3.0+.5*u+(1-lid)*-1.2; mul(gs(Y-cr,.75)*sm(1.12,.8,np.abs(t))*.62,[.6,.42,.37])
        L=[]
        for q in np.linspace(-.8,1,30 if f else 22): j=np.interp(q,u[0],np.arange(N)) if s>0 else 0; x=31+15.2*q; yu=23.2+q*.9+6.1*lid*(1-abs(q+.12)**2.1*.98)*max(0,1-abs(q)**2.3)**.35; l=(2.6 if f else 1.6)*(.6+.5*(q+1)/2); a=1.57-.95*q; L.append(([(s*x,yu),(s*(x+np.cos(a)*l*.6),yu+np.sin(a)*l*.5),(s*(x+np.cos(a)*l),yu+np.sin(a)*l)],.24,.75 if f else .5))
        for q in np.linspace(-.5,.9,15): x=31+15.2*q; yl=23.2+q*.9-4.6*(1-abs(q-.12)**2.2)*max(0,1-abs(q)**2.3)**.35; L.append(([(s*x,yl),(s*(x+q*.8),yl-1.1)],.2,.3))
        over(strokes(L,.8),dk)
    # burun delikleri
    over(np.clip(gs((A-6.6)/3.5,1)*gs((Y+15.2+.12*(A-6))/1.7,1)*1.15,0,1)*.8,S*[.3,.17,.14])
    # dudaklar
    w=25.*lipw; t=np.clip(X/w,-1,1); a=np.abs(t); ml=-42.3-.5*np.cos(t*6)+2.3*a**2.4+.35*t; top=ml+(5.6 if f else 4.4)*lipw*(1-a**1.7)*(1-.17*gs(X,2.8))+.0; bot=ml-(7.6 if f else 6.2)*lipw*(1-a**2.1); m=G(((Y<top)&(Y>bot)&(np.abs(X)<w)).astype(float),.55*K)
    lc=lin(lipc) if lipc else S*[.86,.62,.6]; fine=G(r.standard_normal((N,N)),(1.6*K,.28*K)); fine/=fine.std(); mm=m*(.85 if f else .62)*(1-.35*old)
    img=img*(1-mm[...,None])+(lc*(1+.045*fine-.16*(Y>ml))[...,None])*mm[...,None]; over(gs(X,11)*gs(Y-ml+4.2,1.5)*(.17 if f else .08),[1,.88,.85])
    over(gs(Y-ml,.62)*(np.abs(X)<w)*(1-.35*a)*.85,S*[.33,.16,.14]); over(gs(np.abs(X)-w,1.8)*gs(Y-ml+.2,1.6)*.35,S*[.5,.33,.3])
    if kid: mul((noise(r,.5)>2.5)*gs(A-25,20)*gs(Y-2,9)*.5,[.8,.62,.5])
    al=sm(66,52,A+.0004*np.maximum(0,-Y-30)**2*2)*sm(-97,-86,Y)*sm(97,82,Y)
    # kenarda ortalama tene dön
    img=np.clip(img,0,1); o=np.dstack([img,al])*255
    return Image.fromarray(o.astype('uint8'),'RGBA').resize((512,512),Image.LANCZOS)
F=[('#8a5a3c','f',25,'#120c0a','#3a2212',dict(lipc='#8f4640')),            # 0 kasiyer
 ('#d6a07e','f',41,'#3d261a','#6a4a28',dict(lipc='#b0635a')),              # 1 anne
 ('#e2b699','f',31,'#54361f','#5f7350',dict(lipc='#bd6a62',lid=.94)),      # 2 kardes
 ('#ecc3a2','f',33,'#17130f','#2e1c12',dict(lipc='#c06a66',lid=.82)),      # 3 musteri3
 ('#e6bfa6','f',72,'#9a938c','#56707e',dict(lid=.78,brow=.6,lipw=.92)),    # 4 yaslikadin
 ('#a06d48','m',28,'#120d0b','#2f1c10',dict(beard=1)),                     # 5 musteri0
 ('#e8bfa2','m',36,'#7a4022','#5f7350',dict(lid=.95)),                     # 6 cayci
 ('#6b4630','m',39,'#100c0a','#2a180d',dict(beard=.75,brow=1.1,lipw=1.1)), # 7 usta
 ('#cf9a78','m',54,'#5a514c','#525a4c',dict(lid=.86)),                     # 8 baba
 ('#e9c3a8','m',44,'#8a683c','#5a7488',dict(lid=.95,lipw=1.04)),           # 9 firinci
 ('#d3a183','m',74,'#b5afa8','#4d5557',dict(lid=.76,brow=1.1,lipw=.92)),   # 10 dede
 ('#e2b294','m',8,'#4e3220','#5a381c',dict(kid=1,lid=1.08,brow=.6,lipw=.86,lipc='#c47a70')), # 11 cocuk
 ('#7d5238','m',54,'#4a4440','#2f1c10',dict(lid=.88,lipw=1.1)),            # 12 musteri2
 ('#b98a64','m',70,'#a8a29b','#3f2c1c',dict(lid=.76,lipw=.95)),            # 13 yasliadam
 ('#efcdb4','f',31,'#8a6232','#55748a',dict(lipc='#c9736b')),              # 14 musteri1
 ('#d9aa86','m',27,'#33231a','#4d3018',dict(beard=.9))]                    # 15 arkadas
at=Image.new('RGBA',(2048,2048))
from concurrent.futures import ProcessPoolExecutor as P
with P(4) as ex: [at.paste(q.result(),(i%4*512,i//4*512)) for i,q in enumerate([ex.submit(face,i,a,b,c,d,e,**k) for i,(a,b,c,d,e,k) in enumerate(F)])]
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img','face.webp'); at.save(p,quality=82,alpha_quality=70,method=5,exact=True); print(os.path.getsize(p)//1024,'KB')
