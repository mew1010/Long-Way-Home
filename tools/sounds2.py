# Kaynak kayıt gerektirmeyen sentezler (toprak, parke, sirenler, silecek, iniş) ve çarpışma sesleri.
# sounds.py'den sonra çalıştır: python3 tools/sounds2.py (yalnız çarpışma için: --crash-only)
# Döngüler baştan daireseldir (gürültü ters FFT'den, taneler sona taşınca başa sarar), dikişte tık olmaz
import os,sys,json,subprocess,numpy as np
SR=32000;R=np.random.default_rng(11);J='snd/list.json';L=json.load(open(J))
def save(k,x,lp,pk,br='64k'):
    x=x-x.mean();x=x/abs(x).max()*pk;L[k]=round(len(x)/SR,5) if lp else 0
    if lp:n=int(.12*SR);x=np.concatenate([x[-n:],x,x[:n]])
    subprocess.run(['ffmpeg','-v','quiet','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,f'snd/{k}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
eq=lambda x,g:np.fft.irfft(np.fft.rfft(x)*g(np.fft.rfftfreq(len(x),1/SR)),len(x))
band=lambda d,a,b:(lambda x:x/x.std())(eq(R.standard_normal(int(d*SR)),lambda F:(np.maximum(F,1)/a)**2/(1+(np.maximum(F,1)/a)**2)/(1+(F/b)**4)))
def slow(d,f,k): # yavaş dalgalanma, ortalama 1
    x=eq(R.standard_normal(int(d*SR)),lambda F:F<f);return np.clip(1+k*x/x.std(),.15,3)
md=lambda d,*l:(lambda t:sum(g*np.sin(2*np.pi*f*t)*np.exp(-t*1e3/q) for f,q,g in l))(np.arange(int(d*SR))/SR)
def add(o,x,t,g):
    i=(int(t*SR)+np.arange(len(x)))%len(o);np.add.at(o,i,x*g)
def grain(ms,a,b): # yumuşak girişli kısa gürültü tanesi
    n=int(ms*SR/1000);x=np.zeros(4096);x[:n]=R.standard_normal(n)*np.sin(np.linspace(0,np.pi,n))**1.5;x=eq(x,lambda F:(F/a)**2/(1+(F/a)**2)/(1+(F/b)**4));return x/abs(x).max()
if '--crash-only' not in sys.argv:
    # toprak ve ot: boğuk uğultu, ezilen toprak, seyrek taş tıkırtısı
    d=6;o=band(d,45,140)*.13*slow(d,3,.4)+band(d,150,520)*.1*slow(d,9,.7)+band(d,700,1700)*.028*slow(d,14,1.1)
    for _ in range(d*95):add(o,grain(R.uniform(9,34),220,R.uniform(600,1700)),R.uniform(0,d),.5*R.random()**2.2)
    for _ in range(d*9):f=R.uniform(520,1500);add(o,md(.05,(f,6,1),(f*1.63,3,.4),(170,14,.8)),R.uniform(0,d),.1+.55*R.random()**2)
    for _ in range(d*2):add(o,md(.2,(R.uniform(58,88),45,1)),R.uniform(0,d),R.uniform(.3,.9)) # engebe
    save('gravel',np.tanh(o*.8),1,.8)
    # parke taşı: iki dingilin derzlerde tok, neredeyse düzenli vuruşu
    d=6;o=band(d,45,170)*.1*slow(d,4,.5)+band(d,170,600)*.07*slow(d,10,.8);t=0
    while t<d: # derz aralığı ve taşın yüksekliği düzensiz
        g=.25+.75*R.random()**1.4;f=R.uniform(.82,1.25)
        for q,h in((0,1),(R.uniform(.024,.045),R.uniform(.3,.9))):add(o,md(.12,(74*f,26,1),(142*f,18,.8),(305*f,9,.4)),t+q,g*h*.7);add(o,grain(R.uniform(12,28),180,R.uniform(600,1200)),t+q,.4*g*h)
        t+=R.gamma(9,.0095)
    save('cobble',np.tanh(o*.8),1,.8)
    # sirenler: frekans eğrisi (Hz) -> megafondan çıkmış yumuşak harmonikli dalga; toplam faz tam sayı
    def siren(k,f,vol=.36):
        f=np.concatenate(f);c=f.sum()/SR;p=2*np.pi*np.cumsum(f)*round(c)/c/SR;x=np.sin(p)+.16*np.sin(2*p+.2)+.22*np.sin(3*p)+.06*np.sin(5*p);save(k,eq(np.tanh(x*.78),lambda F:(F/420)**2/(1+(F/420)**2)/(1+(F/2050)**4)*(1+.35*np.exp(-((F-1050)/380)**2))),1,vol)
    def wail(d,a,b,up=.45): # yükselip alçalan tek tur
        u=np.linspace(0,1,int(d*SR),endpoint=False);k=np.where(u<up,1-(1-np.minimum(u/up,1))**2,(1-np.clip((u-up)/(1-up),0,1))**1.4);return a*(b/a)**k
    hl=lambda d,*fs:np.concatenate([np.full(int(d*SR),float(f)) for f in fs])
    siren('siren_amb',[wail(3.6,620,1300),wail(3.6,620,1300)]+[wail(.36,680,1250)]*8)
    siren('siren_pol',[wail(.3,640,1300)]*10+[wail(2.6,600,1300)])
    siren('siren_fire',[wail(5,400,900,.5),wail(3,430,900,.5)])
    # tek vuruşlar (bordür aşağıda çarpışma bölümünde üretilir)
    def one(n,*l):
        o=np.zeros(int(n*SR))
        for x,g,t in l:i=int(t*SR);m=min(len(x),len(o)-i);o[i:i+m]+=x[:m]*g
        o[-int(.03*SR):]*=np.linspace(1,0,int(.03*SR));return o
    save('land',one(.32,(md(.25,(82,38,1),(140,22,.5)),1,0),(grain(45,120,900),.55,0),(grain(35,150,1100),.3,.045)),0,.5)
    n=int(.6*SR);u=np.linspace(0,1,n);rub=band(.6,220,750)*np.sin(np.pi*u)**.8*(1+.18*np.sin(2*np.pi*23*u)) # lastiğin ıslak camda kayması
    save('wiper',one(.72,(rub/abs(rub).max(),.7,0),(md(.1,(105,22,1),(190,14,.4)),.5,.58)),0,.62)

# --- Çarpışma, sürtme, cam, dökülen parça ve bordür sesleri (fiziksel darbe + depodaki CC0 dokular) ---
_FC={}
def _foley(k):
    if k not in _FC:
        p=f'snd/{k}.mp3'
        if os.path.exists(p):
            raw=subprocess.run(['ffmpeg','-v','quiet','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
            x=np.frombuffer(raw,np.float32).astype(np.float64);mx=np.max(np.abs(x)) if len(x) else 0.0
            if mx>1e-6:x=x[max(0,int(np.argmax(np.abs(x)>mx*.04))-int(.002*SR)):]
            _FC[k]=x/(np.max(np.abs(x))+1e-12)
        else:_FC[k]=np.zeros(int(.1*SR))
    return _FC[k].copy()
def _eq(x,g):
    n=len(x);m=1<<(2*n-1).bit_length();return np.fft.irfft(np.fft.rfft(x,m)*g(np.fft.rfftfreq(m,1/SR)),m)[:n]
_hp=lambda x,f,o=2:_eq(x,lambda F:(F/max(f,1e-3))**o/(1+(F/max(f,1e-3))**o))
_lp=lambda x,f,o=4:_eq(x,lambda F:1./np.sqrt(1+(F/max(f,1e-3))**o))
_bp=lambda x,a,b:_eq(x,lambda F:((F/max(a,1e-3))**2/(1+(F/max(a,1e-3))**2))/np.sqrt(1+(F/max(b,1e-3))**4))
_bell=lambda x,c,db,w=.75:_eq(x,lambda F:10**(db/20.*np.exp(-((np.log2(np.maximum(F,1.)/c)/w)**2))))
_pkbp=lambda x,c,q=3.:_eq(x,lambda F:1./np.sqrt(1.+(q*(np.maximum(F,1.)/c-c/np.maximum(F,1.)))**2))
_pk=lambda x:x/(np.max(np.abs(x))+1e-12)
_rms=lambda x,r=.18:x*(r/(np.sqrt(np.mean(x**2))+1e-12))
def _res(x,r):
    if abs(r-1.)<1e-4 or len(x)<4:return x.copy()
    if r>1.:x=_lp(x,min(SR*.45,SR*.45/r),4)
    return np.interp(np.linspace(0,len(x)-1,max(4,int(round(len(x)/r)))),np.arange(len(x)),x)
def _conv(x,h):
    m=1<<(len(x)+len(h)-2).bit_length();return np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m)[:len(x)]
def _put(dst,src,t,g=1.):
    i=int(round(t*SR))
    if i>=len(dst):return
    if i<0:src=src[-i:];i=0
    m=min(len(src),len(dst)-i)
    if m>0:dst[i:i+m]+=src[:m]*g
def _fade(x,a=1.,r=40.):
    y=x.copy();na=min(len(y),max(1,int(a*SR/1000)));nr=min(len(y),max(1,int(r*SR/1000)))
    y[:na]*=np.linspace(0,1,na);y[-nr:]*=np.linspace(1,0,nr)**1.5;return y
def _sat(x,d=1.8,a=.18):
    s=np.tanh(d*(x+a*x*np.abs(x)));return s-np.mean(s)
def _savec(k,x,lp=0,pk=.82,br='80k',kdrive=1.12):
    x=x-np.mean(x);mx=np.max(np.abs(x))
    if mx>1e-12:x=np.tanh(x/mx*kdrive)/np.tanh(kdrive)
    save(k,x,lp,pk,br)
def _body_ir(dur,rng,flo,fhi,nm,qlo=4.,qhi=9.,dry=.4,tilt=-.12,refl=True):
    N=int(dur*SR);t=np.arange(N)/SR;ms=np.zeros(N)
    for f0 in np.geomspace(flo,fhi,nm):
        f=f0*rng.uniform(.89,1.12)
        if f>=SR*.46:continue
        u=np.log(max(f,flo)/flo)/max(np.log(fhi/flo),1e-6)
        q=qlo*((qhi/qlo)**np.clip(u,0,1))*rng.uniform(.7,1.35)
        tau=np.clip(q/(np.pi*f),.002,dur*.65)
        amp=((f/flo)**tilt)*rng.uniform(.55,1.35)/np.sqrt(tau*SR*nm)
        L=min(N,int(tau*6.5*SR)+1);tt=t[:L]
        ms[:L]+=amp*np.sin(2*np.pi*f*tt+rng.uniform(0,2*np.pi))*np.exp(-tt/tau)
    ms/=np.sqrt(np.sum(ms**2))+1e-12;h=ms*np.sqrt(max(0.,1.-dry**2))
    if dry>0:h[0]+=dry
    if refl:
        for _ in range(7):
            dt=rng.uniform(.0025,.022);idx=int(dt*SR)
            if idx<N:h[idx]+=rng.uniform(-.14,.14)*np.exp(-dt/.014)
    return h/(np.sqrt(np.sum(h**2))+1e-12)
def _thump(dur,rng,flo=36,fhi=165,nm=12,q=3.2,stages=((0.,1.),(.016,.78),(.04,.48)),nmix=.48):
    N=int(dur*SR);exc=np.zeros(N)
    for t0,g in stages:
        L=int(.032*SR);tt=np.arange(L)/SR
        p=(1-np.exp(-tt/.0018))*np.exp(-tt/rng.uniform(.005,.011))
        b=_pk(_lp(rng.standard_normal(L),fhi*2.2)*np.exp(-tt/rng.uniform(.007,.016)))
        _put(exc,(p*(1-nmix)+b*nmix)*g,t0)
    ir=_body_ir(min(dur,.45),rng,flo,fhi,nm,q*.85,q*1.15,0.,-.18,False)
    return _pk(_lp(_hp(_conv(exc,ir),26,2),fhi*1.9,4))
def _crackle(dur,rng,cnt,ts=0.,te=None,skew=1.7,flo=260,fhi=5200,bms=(1.5,14.),sp=.45):
    N=int(dur*SR);te=dur*.8 if te is None else te;o=np.zeros(N)
    for _ in range(cnt):
        u=rng.random()**skew;t0=ts+u*(te-ts);ms=rng.uniform(*bms);L=max(16,int(ms*SR/1000));tt=np.arange(L)/SR
        if rng.random()<sp:
            sig=rng.standard_normal(L)*(1-np.exp(-tt/.00025))*np.exp(-tt/(ms/4200.))
            fc=np.exp(rng.uniform(np.log(flo),np.log(fhi)));sig=_bp(sig,fc*.5,min(fc*2.1,SR*.45))
        else:sig=rng.standard_normal(L)*np.sin(np.linspace(0,np.pi,L))**1.2
        _put(o,_pk(sig),t0,(.25+.75*rng.random()**1.3)*(1.-.55*u))
    return _bp(o,flo*.7,min(fhi*1.2,SR*.46))
def _crumple(dur,rng,inten=1.,tspan=.45,ftau=.12):
    N=int(dur*SR);t=np.arange(N)/SR
    exc=_crackle(dur,rng,int(60+95*inten),0.,tspan,1.6,220,5400,(1.8,15.),.54)
    fenv=np.exp(-t/ftau)*(1-np.exp(-t/.0025))
    mod=_lp(rng.standard_normal(N),34);mod=np.clip(.55+1.15*mod/(np.std(mod)+1e-9),.05,2.3)
    tear=_bp(rng.standard_normal(N),240,4400)*fenv*mod
    ho=_res(_foley('hood_open'),rng.uniform(.82,1.32));hseg=np.zeros(N);_put(hseg,_hp(ho,320),rng.uniform(.01,.045),.42)
    raw=_pk(exc)*.92+_pk(tear)*.70+_pk(hseg)*.45
    ir=_body_ir(.20,rng,170,4400,46,4.,9.,.52,-.14,True)
    return _pk(_bp(_sat(_pk(_conv(raw,ir)),1.7+.65*inten,.22),150,5800))
def _ggrain(rng,sz=1.):
    N=max(64,int(rng.uniform(.018,.055)*sz*SR));t=np.arange(N)/SR;y=np.zeros(N)
    cl=min(N,int(rng.uniform(.0004,.0012)*SR));y[:cl]+=rng.standard_normal(cl)*np.exp(-np.arange(cl)/(cl*.35))*.85
    f0=rng.uniform(2400,6800)/(sz**.35)
    for _ in range(rng.integers(3,6)):
        f=f0*rng.uniform(1.,2.3)
        if f<SR*.47:y+=rng.uniform(.3,1.)*np.sin(2*np.pi*f*t+rng.uniform(0,6.28))*np.exp(-t/(rng.uniform(.003,.014)*(4000./f)**.55*sz))
    return _pk(_hp(y,1800,2))
def _bounces(t0,dt0,e,nmax,rng):
    ts,vs=[],[];t,dt,v=t0,dt0,1.
    for _ in range(nmax):
        ts.append(t);vs.append(v);dt*=e*rng.uniform(.84,1.14);v*=e*rng.uniform(.80,1.04);t+=dt
        if dt<.015 or v<.05:break
    return ts,vs
def _pclack(rng,sz=1.,pt=1.):
    N=max(96,int(.048*sz*SR));t=np.arange(N)/SR
    exc=rng.standard_normal(N)*(1-np.exp(-t/.0004))*np.exp(-t/(.0035*sz))
    y=(_pkbp(exc,rng.uniform(230,380)*pt,rng.uniform(2.2,3.6))*.85+_pkbp(exc,rng.uniform(700,1300)*pt,rng.uniform(2.6,4.2))
       +_pkbp(exc,rng.uniform(2000,3600)*pt,rng.uniform(2.,3.6))*.60+_bp(exc,1200,5600)*.35)
    sr=_res(_foley(f'step_road_{rng.integers(1,4)}')[:int(.035*SR)],rng.uniform(1.5,2.3)*pt);_put(y,_hp(sr,480),0.,.32)
    return _pk(_bp(y*np.exp(-t/(.014*sz)),150,6400))
def _mclink(rng,pt=1.):
    N=int(.065*SR);t=np.arange(N)/SR;exc=rng.standard_normal(N)*np.exp(-t/.0022);f0=rng.uniform(1150,2250)*pt
    y=(_pkbp(exc,f0,rng.uniform(7,13))*.85+_pkbp(exc,min(f0*rng.uniform(1.62,1.88),SR*.44),rng.uniform(8,14))*.65
       +_pkbp(exc,min(f0*rng.uniform(2.45,2.95),SR*.44),rng.uniform(6,12))*.45+_bp(exc,2400,7200)*.42)
    bt=_res(_foley('belt')[:int(.04*SR)],rng.uniform(1.1,1.8)*pt);_put(y,_hp(bt,900),0.,.35)
    return _pk(_bp(y*np.exp(-t/.022),550,7500))

def _make_graze(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.44,.52);N=int(dur*SR);t=np.arange(N)/SR;o=np.zeros(N)
    pt=rng.uniform(.05,.10);env=np.where(t<pt,(t/pt)**.75,np.exp(-(t-pt)/rng.uniform(.095,.14)))
    fl=np.clip(.65+.45*_lp(rng.standard_normal(N),40)/.25,.15,1.85)
    sc=(_bp(rng.standard_normal(N),280,1400)*.85+_bp(rng.standard_normal(N),1200,4800)*.72)*env*fl
    tk=_crackle(dur,rng,34,.008,dur*.72,1.25,450,4600,(1.2,6.),.52)
    ir=_body_ir(.11,rng,180,3400,26,3.,6.,.58,-.18,False)
    o+=_pk(_conv(_pk(sc)*.85+_pk(tk)*.55,ir))*.90
    o+=_thump(dur,rng,85,250,8,2.4,((.01,.8),(.045,.48)),.62)*.52
    _put(o,_bp(_res(_foley('door_close')[:int(.09*SR)],rng.uniform(1.38,1.65)),160,2800),rng.uniform(.006,.018),.34)
    return _fade(_lp(_bell(o,1400,1.5,1.),5800,4),8.,50.)

def _make_light(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.46,.54);N=int(dur*SR);o=np.zeros(N);t=np.arange(N)/SR
    _put(o,_bp(_res(_foley(['door_close','trunk_close','hood_close'][sd%3]),rng.uniform(1.18,1.40)),70,4200),0.,.88)
    _put(o,_bp(_res(_foley('place'),rng.uniform(1.22,1.50)),130,3200),rng.uniform(.014,.026),.42)
    o+=_thump(dur,rng,75,245,9,2.6,((0.,1.),(rng.uniform(.018,.030),.52)),.56)*.62
    o+=_pk(_crackle(dur,rng,24,0.,.14,2.1,450,4600,(1.2,7.5),.65))*.48
    for k in range(rng.integers(3,6)):
        _put(o,_pclack(rng,rng.uniform(.8,1.2),rng.uniform(.85,1.25)),rng.uniform(.008,.07)+k*rng.uniform(.018,.038),rng.uniform(.22,.44)*(.80**k))
    o+=_pk(_bp(rng.standard_normal(N),550,3800)*np.exp(-t/.055)*(1-np.exp(-t/.002)))*.22
    return _fade(_bell(_bell(_hp(o,50,2),150,2.,.85),1500,1.5,1.),1.,45.)

def _make_mid(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.98,1.12);N=int(dur*SR);o=np.zeros(N)
    _put(o,_hp(_res(_foley('hood_close'),rng.uniform(.82,1.00)),40),0.,.96)
    _put(o,_bp(_res(_foley('trunk_close'),rng.uniform(.88,1.12)),75,5000),rng.uniform(.012,.025),.72)
    o+=_thump(dur,rng,44,185,12,3.2,((0.,1.),(rng.uniform(.014,.024),.82),(rng.uniform(.042,.064),.50)),.45)*1.20
    o+=_crumple(dur,rng,.95,rng.uniform(.30,.40),.145)*.96
    o+=_pk(_crackle(dur,rng,26,0.,.14,2.1,800,6000,(1.,5.5),.72))*.45
    for _ in range(rng.integers(4,7)):
        tc=rng.uniform(.08,.45)
        if rng.random()<.65:_put(o,_pclack(rng,rng.uniform(.75,1.15),rng.uniform(.8,1.35)),tc,rng.uniform(.16,.32))
        else:_put(o,_mclink(rng,rng.uniform(.8,1.3)),tc,rng.uniform(.12,.24))
    return _fade(_lp(_bell(_bell(_hp(o,34,2),105,3.,.85),1600,1.5,1.),8500,4),.8,70.)

def _make_heavy(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(1.48,1.62);N=int(dur*SR);o=np.zeros(N)
    _put(o,_hp(_res(_foley('hood_close'),rng.uniform(.55,.68)),30),0.,1.18)
    _put(o,_hp(_res(_foley('trunk_close'),rng.uniform(.66,.82)),42),rng.uniform(.016,.032),.92)
    _put(o,_bp(_res(_foley('door_close'),rng.uniform(.74,.90)),90,5000),rng.uniform(.055,.095),.68)
    o+=_thump(dur,rng,30,150,15,3.8,((0.,1.),(.017,.94),(.042,.78),(.090,.56),(.175,.36)),.44)*1.62
    o+=_crumple(dur,rng,1.45,rng.uniform(.48,.66),.22)*1.00
    _put(o,_crumple(dur,rng,.95,.36,.16),rng.uniform(.075,.145),.56)
    o+=_pk(_crackle(dur,rng,42,0.,.26,1.9,700,6200,(1.2,8.),.68))*.48
    _put(o,_bp(_res(_foley('hood_open'),rng.uniform(.56,.76)),140,2400),rng.uniform(.18,.30),.40)
    for _ in range(rng.integers(6,10)):
        tc=rng.uniform(.12,.82)
        if rng.random()<.55:_put(o,_pclack(rng,rng.uniform(.85,1.3),rng.uniform(.7,1.25)),tc,rng.uniform(.15,.30))
        else:_put(o,_mclink(rng,rng.uniform(.65,1.2)),tc,rng.uniform(.12,.25))
    return _fade(_lp(_bell(_bell(_hp(o,28,2),72,4.5,.9),1500,1.5,1.),9000,4),.8,100.)

def _make_glass(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(1.24,1.36);N=int(dur*SR);t=np.arange(N)/SR;o=np.zeros(N)
    cL=int(.048*SR);ct=np.arange(cL)/SR;cr=rng.standard_normal(cL)*(1-np.exp(-ct/.0003))*np.exp(-ct/.007)
    crack=_pk(_bp(cr,1200,6800)+_bp(cr,520,1800)*.42)
    for dt_f,gf in((0.,1.),(rng.uniform(.005,.012),.82),(rng.uniform(.014,.025),.65)):_put(o,crack,dt_f,gf*.95)
    for _ in range(rng.integers(205,250)):
        tg=.010+rng.gamma(1.65,.11)
        if tg<dur-.12:_put(o,_ggrain(rng,rng.uniform(.65,1.40)),tg,rng.uniform(.10,.42)*np.exp(-tg/.42))
    penv=np.where(t<.055,t/.055,np.exp(-(t-.055)/.22))*(t>.012)
    gmod=np.clip(.5+.95*_lp(rng.standard_normal(N),58)/.25,.05,2.)
    o+=_pk(_bp(rng.standard_normal(N),2800,11000)*penv*gmod)*.34
    for _ in range(rng.integers(15,21)):
        ts,vs=_bounces(rng.uniform(.16,.56),rng.uniform(.055,.125),rng.uniform(.45,.62),6,rng);sz=rng.uniform(.6,1.15)
        for tb,vb in zip(ts,vs):
            if tb<dur-.05:_put(o,_ggrain(rng,sz),tb,vb*rng.uniform(.15,.30))
    return _fade(_bell(_bell(_hp(o,750,2),3200,4.5,.9),8800,-3.5,.8),.6,70.)

def _make_debris(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(1.20,1.35);N=int(dur*SR);o=np.zeros(N)
    for _ in range(rng.integers(3,5)):
        ts,vs=_bounces(rng.uniform(.02,.24),rng.uniform(.10,.19),rng.uniform(.46,.62),7,rng);bp0=rng.uniform(.75,1.25);sz=rng.uniform(.85,1.30)
        for tb,vb in zip(ts,vs):
            if tb<dur-.07:
                _put(o,_pclack(rng,sz,bp0*rng.uniform(.92,1.08)),tb,vb*rng.uniform(.55,.90))
                if vb>.40:
                    sl=int(rng.uniform(.025,.065)*SR);st=np.arange(sl)/SR
                    _put(o,_pk(_bp(rng.standard_normal(sl),700,4200)*np.exp(-st/.017)),tb+.004,vb*.28)
    for _ in range(rng.integers(2,4)):
        ts,vs=_bounces(rng.uniform(.07,.40),rng.uniform(.065,.14),rng.uniform(.50,.64),8,rng);bp0=rng.uniform(.80,1.35)
        for tb,vb in zip(ts,vs):
            if tb<dur-.06:_put(o,_mclink(rng,bp0*rng.uniform(.92,1.08)),tb,vb*rng.uniform(.34,.58))
    for _ in range(rng.integers(24,38)):
        tb=rng.uniform(.04,dur-.12)
        if rng.random()<.40:_put(o,_ggrain(rng,rng.uniform(.55,.9)),tb,rng.uniform(.09,.24))
        else:_put(o,_hp(_res(_foley(f'step_road_{rng.integers(1,4)}')[:int(.028*SR)],rng.uniform(1.4,2.6)),650),tb,rng.uniform(.14,.32))
    return _fade(_bell(_hp(o,150,2),1600,2.,1.),1.5,75.)

def _make_rail(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(1.04,1.16);N=int(dur*SR);t=np.arange(N)/SR;o=np.zeros(N)
    _put(o,_hp(_res(_foley('hood_close'),rng.uniform(1.02,1.18)),60),0.,.94)
    o+=_thump(dur,rng,56,220,10,3.,((0.,1.),(.016,.70),(.045,.40)),.50)*.98
    exc=np.zeros(N)
    for tp,gp in((0.,1.),(rng.uniform(.014,.024),.65),(rng.uniform(.038,.056),.42)):
        L=int(.018*SR);tt=np.arange(L)/SR;_put(exc,(rng.standard_normal(L)*.80+np.exp(-tt/.0015)*.45)*np.exp(-tt/.0055),tp,gp)
    exc+=_pk(_crackle(dur,rng,56,0.,.32,1.55,320,5400,(1.5,10.),.58))*.76
    fb=rng.uniform(155,185);ir=np.zeros(int(.65*SR));ti=np.arange(len(ir))/SR
    # Cıvatalı karayolu bariyeri: daha sıkı sönümlü çelik kiriş titreşimi (çan gibi uzamaz)
    for fm,tau,gm in((fb, .165,.82),(fb*1.05,.14,.62),(fb*2.16,.15,.94),(fb*2.25,.12,.68),(fb*3.58,.125,.98),
                     (fb*3.72,.10,.65),(fb*5.38,.095,.88),(fb*7.55,.075,.72),(fb*10.2,.058,.56),(fb*13.7,.044,.42)):
        fm*=rng.uniform(.96,1.04)
        if fm<SR*.45:ir+=(gm/np.sqrt(tau*SR))*np.sin(2*np.pi*fm*ti+rng.uniform(0,6.28))*np.exp(-ti/tau)
    ir/=np.sqrt(np.sum(ir**2))+1e-12
    ir=ir*.80+_body_ir(.65,rng,340,4800,32,8.,16.,.38,-.08,True)*.60;ir/=np.sqrt(np.sum(ir**2))+1e-12
    o+=_bp(_sat(_pk(_conv(exc,ir)),1.58,.14),115,6800)*1.05
    o+=_pk(_bp(rng.standard_normal(N),1100,5600)*np.exp(-t/.085)*(1-np.exp(-t/.002)))*.36
    return _fade(_bell(_bell(o,180,2.,.85),1300,2.5,1.),.8,85.)

def _make_wall(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.94,1.05);N=int(dur*SR);t=np.arange(N)/SR;o=np.zeros(N)
    o+=_thump(dur,rng,34,170,14,2.4,((0.,1.),(.010,.86),(.028,.44)),.58)*1.65
    for k,(ds,rt,gs) in enumerate(((0.,.60,.74),(.012,.84,.58),(.028,1.12,.40))):
        _put(o,_bp(_res(_foley(f'step_road_{(sd+k)%3+1}'),rt*rng.uniform(.92,1.08)),140,4400),ds,gs)
    grit=_bp(rng.standard_normal(N),200,3800)*(1-np.exp(-t/.0018))*np.exp(-t/.072)
    crb=_crackle(dur,rng,56,0.,.24,2.1,240,4200,(1.2,9.),.50)
    sir=_body_ir(.065,rng,100,2400,24,1.7,3.,.68,-.22,True)
    o+=_bp(_sat(_pk(_conv(_pk(grit)*.85+_pk(crb)*.70,sir)),1.45,.12),130,4200)*.82
    for _ in range(rng.integers(26,40)):
        tr=.07+(rng.random()**1.4)*(dur-.18)
        _put(o,_bp(_res(_foley(f'step_road_{rng.integers(1,4)}')[:int(.032*SR)],rng.uniform(1.35,2.6)),450,4000),tr,rng.uniform(.10,.28)*np.exp(-tr/.55))
    return _fade(_lp(_bell(_bell(_hp(o,32,2),85,4.2,.85),900,1.5,1.),5200,4),.8,70.)

def _make_tree(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(1.04,1.15);N=int(dur*SR);o=np.zeros(N)
    _put(o,_hp(_res(_foley('place'),rng.uniform(.54,.66)),40),0.,1.28)
    _put(o,_bp(_res(_foley('place'),rng.uniform(.86,1.04)),140,3800),rng.uniform(.008,.018),.68)
    o+=_thump(dur,rng,56,235,11,3.2,((0.,1.),(.015,.72),(.038,.34)),.42)*1.20
    for k in range(rng.integers(5,8)):
        ts=rng.uniform(.006,.055)+k*rng.uniform(.014,.032)
        if ts>.34:break
        Ls=int(rng.uniform(.014,.030)*SR);tt=np.arange(Ls)/SR
        exc=rng.standard_normal(Ls)*(1-np.exp(-tt/.0003))*np.exp(-tt/rng.uniform(.0020,.0045))
        snap=_pkbp(exc,rng.uniform(380,880),3.2)*.90+_pkbp(exc,rng.uniform(1300,2800),2.8)*.65+_bp(exc,700,4200)*.38
        _put(o,_pk(snap),ts,rng.uniform(.28,.52)*(.86**k))
    # Yumuşak girişli yaprak hışırtısı (2200 Hz üstü, adım darbesi olmadan) + ince dal tıkırtıları
    for k in range(4):
        lf=_fade(_hp(_res(_foley(f'step_grass_{(sd+k)%3+1}'),rng.uniform(.78,1.25)),2200,2),25.,65.)
        _put(o,lf,rng.uniform(.09,.30)+k*.14,rng.uniform(.10,.17)*(.85**k))
    for _ in range(rng.integers(5,9)):
        _put(o,_pclack(rng,.38,rng.uniform(1.6,2.4)),rng.uniform(.20,dur-.14),rng.uniform(.07,.15))
    return _fade(_lp(_bell(_bell(_bell(_hp(o,40,2),145,3.,.85),750,1.5,.9),3800,-3.,.9),6200,4),.8,75.)

def _make_sign(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.90,1.02);N=int(dur*SR);o=np.zeros(N)
    _put(o,_bp(_res(_foley('hood_close')[:int(.22*SR)],rng.uniform(1.55,1.90)),200,5800),0.,.78)
    exc=np.zeros(N);L0=int(.015*SR);exc[:L0]=rng.standard_normal(L0)*np.exp(-np.arange(L0)/(.0032*SR))
    _put(exc,rng.standard_normal(L0)*np.exp(-np.arange(L0)/(.004*SR)),.022,.58)
    sir=_body_ir(.32,rng,280,4000,32,8.5,17.,.45,-.12,True)
    o+=_bp(_sat(_pk(_conv(exc,sir)),1.35,.10),200,6200)*.95
    o+=_thump(dur,rng,110,380,8,2.8,((0.,.85),(.018,.45)),.52)*.62
    ts,vs=_bounces(rng.uniform(.24,.33),rng.uniform(.13,.19),rng.uniform(.48,.60),5,rng)
    for tb,vb in zip(ts,vs):
        if tb<dur-.10:
            L1=int(.08*SR);e1=np.zeros(L1);e1[:int(.004*SR)]=rng.standard_normal(int(.004*SR))*np.exp(-np.arange(int(.004*SR))/(.0014*SR))
            _put(o,_pk(_conv(e1,sir[:min(len(sir),L1)])),tb,vb*.62);_put(o,_mclink(rng,rng.uniform(.85,1.35)),tb+.003,vb*.32)
    return _fade(_bell(_bell(_hp(o,115,2),500,2.5,.9),1800,1.5,1.),.8,65.)

def _make_cone(sd):
    rng=np.random.default_rng(sd);dur=rng.uniform(.58,.66);N=int(dur*SR);o=np.zeros(N)
    def chit(sz=1.,pt=1.):
        L=int(.075*SR);tt=np.arange(L)/SR;exc=rng.standard_normal(L)*(1-np.exp(-tt/.0008))*np.exp(-tt/(.0055*sz));fc=rng.uniform(140,195)*pt
        y=(_pkbp(exc,fc,2.6)*1.25+_pkbp(exc,fc*2.3,2.8)*.82+_pkbp(exc,rng.uniform(850,1600)*pt,2.4)*.60+_bp(exc,1500,4600)*.34)*np.exp(-tt/(.018*sz))
        return _pk(_bp(y,90,5000))
    o+=_thump(dur,rng,95,260,7,2.2,((0.,.9),),.55)*.52
    _put(o,chit(1.15,rng.uniform(.90,1.08)),0.,.95)
    _put(o,_bp(_res(_foley('door_close')[:int(.055*SR)],rng.uniform(1.7,2.1)),120,2400),0.,.50)
    _put(o,_pclack(rng,.85,rng.uniform(.85,1.15)),.014,.36)
    ts,vs=_bounces(rng.uniform(.13,.19),rng.uniform(.10,.15),rng.uniform(.50,.62),5,rng)
    for tb,vb in zip(ts,vs):
        if tb<dur-.07:_put(o,chit(.85,rng.uniform(1.08,1.38)),tb,vb*.55);_put(o,_pclack(rng,.62,rng.uniform(1.15,1.55)),tb+.002,vb*.32)
    return _fade(_hp(o,80,2),.8,48.)

def _make_scrape(sd):
    rng=np.random.default_rng(sd);dur=2.;N=int(dur*SR)
    ceq=lambda x,g:np.fft.irfft(np.fft.rfft(x)*g(np.fft.rfftfreq(len(x),1/SR)),len(x))
    cbp=lambda x,a,b:ceq(x,lambda F:((np.maximum(F,1)/a)**2/(1+(np.maximum(F,1)/a)**2))/np.sqrt(1+(F/b)**4))
    clp=lambda x,b:ceq(x,lambda F:1./np.sqrt(1+(F/b)**4))
    def cadd(dst,src,ts,g):i=(int(ts*SR)+np.arange(len(src)))%len(dst);np.add.at(dst,i,src*g)
    # Düzgün sürekli metal sürtünmesi (ritmik nabız ve taşlama uğultusu olmadan)
    p1=clp(rng.standard_normal(N),1.5);p1=np.clip(1.+.13*p1/(np.std(p1)+1e-9),.72,1.32)
    p2=clp(rng.standard_normal(N),13.);p2=np.clip(1.+.26*p2/(np.std(p2)+1e-9),.52,1.55)
    raw=(_rms(cbp(rng.standard_normal(N),220,760),.18)*p1+_rms(cbp(rng.standard_normal(N),720,2800),.36)*p1*p2
         +_rms(cbp(rng.standard_normal(N),2500,6200),.26)*p2)
    ch=np.zeros(N)
    for _ in range(int(dur*360)):
        L=max(20,int(rng.uniform(1.1,6.5)*SR/1000));g=rng.standard_normal(L)*np.sin(np.linspace(0,np.pi,L))**1.2
        fc=np.exp(rng.uniform(np.log(550),np.log(5600)));cadd(ch,_pk(_bp(g,fc*.55,min(fc*2.,SR*.45))),rng.uniform(0,dur),rng.uniform(.14,.58)**1.35)
    sn=np.zeros(N)
    for _ in range(14):
        L=int(.042*SR);tt=np.arange(L)/SR;e=rng.standard_normal(L)*np.exp(-tt/.0065)
        cadd(sn,_pk(_pkbp(e,rng.uniform(320,700),3.8)*.70+_pkbp(e,rng.uniform(1200,2800),4.6)*.80),rng.uniform(0,dur),rng.uniform(.22,.48))
    raw+=_rms(ch,.28)+_rms(sn,.14)
    ir=_body_ir(.085,rng,260,5000,34,3.4,7.8,.60,-.08,False);ip=np.zeros(N);ip[:len(ir)]=ir
    y=np.fft.irfft(np.fft.rfft(raw)*np.fft.rfft(ip),N)
    return cbp(_sat(_pk(y),1.15,.08),180,6800)

def _make_kerb(sd):
    rng=np.random.default_rng(sd);dur=.34;N=int(dur*SR);o=np.zeros(N)
    for t0,g,fs in((0.,1.,1.),(.086,.45,.93)):
        _put(o,_thump(.20,rng,55*fs,195*fs,10,2.5,((0.,1.),),.52),t0,g*.92)
        sl=int(.042*SR);st=np.arange(sl)/SR
        _put(o,_pk(_bp(rng.standard_normal(sl)*(1-np.exp(-st/.0009))*np.exp(-st/.0085),200,1800)),t0,g*.62)
        _put(o,_bp(_res(_foley('door_close')[:int(.08*SR)],.92*fs),65,900),t0+.002,g*.56)
    return _fade(_lp(_bell(_bell(_hp(o,40,2),120,2.,.85),420,2.,.9),2600,4),1.,42.)

for _k,_x,_lp0,_pk0,_br,_kd in(
    ('crash_graze_1',_make_graze(101),0,.78,'64k',1.12),('crash_graze_2',_make_graze(102),0,.78,'64k',1.12),
    ('crash_light_1',_make_light(201),0,.82,'64k',1.12),('crash_light_2',_make_light(202),0,.82,'64k',1.12),('crash_light_3',_make_light(203),0,.82,'64k',1.12),
    ('crash_mid_1',_make_mid(301),0,.83,'96k',1.12),('crash_mid_2',_make_mid(302),0,.83,'96k',1.12),('crash_mid_3',_make_mid(303),0,.83,'96k',1.12),
    ('crash_heavy_1',_make_heavy(401),0,.84,'96k',1.12),('crash_heavy_2',_make_heavy(402),0,.84,'96k',1.12),('crash_heavy_3',_make_heavy(403),0,.84,'96k',1.12),
    ('glass',_make_glass(501),0,.80,'96k',1.12),('glass_2',_make_glass(502),0,.80,'96k',1.12),
    ('debris_1',_make_debris(601),0,.80,'64k',1.42),('debris_2',_make_debris(602),0,.80,'64k',1.42),('debris_3',_make_debris(603),0,.80,'64k',1.42),
    ('crash_rail_1',_make_rail(701),0,.83,'80k',1.12),('crash_rail_2',_make_rail(702),0,.83,'80k',1.12),
    ('crash_wall_1',_make_wall(801),0,.84,'80k',1.12),('crash_wall_2',_make_wall(802),0,.84,'80k',1.12),
    ('crash_tree_1',_make_tree(901),0,.83,'80k',1.12),('crash_tree_2',_make_tree(902),0,.83,'80k',1.12),
    ('crash_sign_1',_make_sign(1001),0,.80,'64k',1.12),('crash_sign_2',_make_sign(1002),0,.80,'64k',1.12),
    ('crash_cone_1',_make_cone(1101),0,.80,'64k',1.12),('crash_cone_2',_make_cone(1102),0,.80,'64k',1.12),
    ('scrape',_make_scrape(1201),1,.76,'64k',1.10),('kerb',_make_kerb(1301),0,.83,'64k',1.12),
):_savec(_k,_x,_lp0,_pk0,_br,_kd)
open(J,'w').write(json.dumps(L))
