# Kaynak kayıt gerektirmeyen sentezler (toprak, parke, sirenler, silecek, bordür, iniş). sounds.py'den sonra çalıştır: python3 tools/sounds2.py
# Döngüler baştan daireseldir (gürültü ters FFT'den, taneler sona taşınca başa sarar), dikişte tık olmaz
import json,subprocess,numpy as np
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
# tek vuruşlar
def one(n,*l):
    o=np.zeros(int(n*SR))
    for x,g,t in l:i=int(t*SR);m=min(len(x),len(o)-i);o[i:i+m]+=x[:m]*g
    o[-int(.03*SR):]*=np.linspace(1,0,int(.03*SR));return o
save('kerb',np.tanh(one(.5,(md(.45,(52,75,1),(88,50,.8),(165,24,.45)),1,0),(grain(40,90,480),.6,0),(md(.1,(410,10,1),(690,7,.5)),.16,.035),(md(.3,(60,60,1)),.35,.13))*1.3),0,.9)
save('land',one(.32,(md(.25,(82,38,1),(140,22,.5)),1,0),(grain(45,120,900),.55,0),(grain(35,150,1100),.3,.045)),0,.5)
n=int(.6*SR);u=np.linspace(0,1,n);rub=band(.6,220,750)*np.sin(np.pi*u)**.8*(1+.18*np.sin(2*np.pi*23*u)) # lastiğin ıslak camda kayması
save('wiper',one(.72,(rub/abs(rub).max(),.7,0),(md(.1,(105,22,1),(190,14,.4)),.5,.58)),0,.62)
open(J,'w').write(json.dumps(L))
