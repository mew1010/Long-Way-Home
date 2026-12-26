# Yol dışı, siren, silecek vb. sentezleri: tools/sounds2.py (bundan sonra çalıştır)
# Gerçek kayıtlar (CC0/CC-BY) + Neon'un sentezleri -> snd/*.mp3. Karışım oranları Neon'un önerisi. Döngüler iki ucundan .12 sn sarılır, oyun içeriden çalar
import sys,json,subprocess,numpy as np
S=sys.argv[1]+'/';SR=32000;L={}
def load(f,a=0,b=1e9,sr=SR):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',S+f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32);assert len(x),f;return x[int(a*sr):int(min(b*sr,len(x)))].astype(float)
def loop(x,xf=.4): # uçları eşit güçle çapraz geçir
    n=int(xf*SR);t=np.linspace(0,1,n);y=x[:-n].copy();y[:n]=x[:n]*np.sin(t*np.pi/2)+x[-n:]*np.cos(t*np.pi/2);return y
def save(k,x,lp,pk=.89,br='64k'):
    x=x-x.mean();x=x/abs(x).max()*pk;L[k]=round(len(x)/SR,5) if lp else 0
    if lp:
        n=int(.12*SR);x=np.concatenate([x[-n:],x,x[:n]])
    subprocess.run(['ffmpeg','-v','quiet','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,f'snd/{k}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
def eq(x,g): # g(frekans) -> kazanç; sıfır dolgulu FFT ile sondaki dairesel sarma tıkı önlenir
    n=len(x);m=1<<(2*n-1).bit_length();return np.fft.irfft(np.fft.rfft(x,m)*g(np.fft.rfftfreq(m,1/SR)),m)[:n]
hp=lambda x,f:eq(x,lambda F:(F/f)**2/(1+(F/f)**2))
lp=lambda x,f:eq(x,lambda F:1/(1+(F/f)**4)**.5)
bell=lambda c,db,w:(lambda F:10**(db/20*np.exp(-(np.log2(np.maximum(F,1)/c)/w)**2)))
def mix(*l):
    n=max(int(t*SR)+len(x) for x,g,t in l);o=np.zeros(n)
    for x,g,t in l:o[int(t*SR):int(t*SR)+len(x)]+=x/abs(x).max()*g
    return np.tanh(o*1.15)
N=lambda k:load('neon_wav/'+k+'.wav')
# motor: tek gerçek kayıttan (krank 2280 dev/dk) beş devir katmanı; formant %55 geri düzeltilir
E0=2280;raw=hp(load('snd/engine.wav'),30)
def env(x):
    P=np.abs(np.fft.rfft(x*np.hanning(len(x))));F=np.fft.rfftfreq(len(x),1/SR);g=np.geomspace(60,12000,40);return g,np.array([np.sqrt(np.mean(P[(F>c/1.35)&(F<c*1.35)]**2)) for c in g])
def layer(r):
    n=int(len(raw)*E0/r);x=np.interp(np.arange(n)*r/E0,np.arange(len(raw)),lp(raw,min(15000,15000*E0/r)));g,a=env(raw);_,b=env(x);c=np.clip((a/a.max())/(b/b.max()+1e-9),.1,10)**.55
    return eq(x,lambda F:np.interp(np.log(np.maximum(F,60)),np.log(g),c))
for r in[900,1500,2300,3400,4800]:
    x=layer(r);x/=x.std();x=eq(x,bell(60,2.5 if r==900 else 0,.6))
    on=np.tanh(eq(x,lambda F:bell(1500,4,1)(F)*bell(220,2,.7)(F))*.55*1.7);on=eq(on,lambda F:10**(-(3 if r==4800 else 0)/20*(F>4000)))
    off=lp(x,np.interp(r,[900,4800],[700,2000]))
    save(f'on_{r}',loop(on,.22),1,br='96k');save(f'off_{r}',loop(off,.22),1)
x=layer(E0*.6);save('diesel',loop(eq(lp(x,240),lambda F:1)+.25*eq(x,bell(800,0,1))*(.6+.4*np.sign(np.sin(np.arange(len(x))/SR*2*np.pi*11.4))),.22),1)
B=lambda k:load('snd/bfh1_'+k+'.ogg');Q=load('snd/qubodup_crash.ogg');sac=lambda k:hp(lp(N(k),1200),300)
for i in(1,2,3):
    save(f'crash_heavy_{i}',mix((Q,1,0),(B('hit_02'),.8,0),(sac(f'crash_heavy_{i}'),.24,.03),(B(f'metal_falling_0{i}'),.55,.12),(B(f'glass_breaking_0{i}'),.5,.05),(B(f'glass_falling_0{i}'),.35,.45),(B(f'metal_falling_0{i%3+2}'),.3,.7)),0,br='96k')
    save(f'crash_mid_{i}',mix((B(f'metal_hit_0{i+1}'),.9,0),(B(['hit_01','hit_03','hit_06'][i-1]),.7,0),(sac(f'crash_mid_{i}'),.18,.03),(B(f'metal_falling_0{i+1}'),.35,.1)),0,br='96k')
for i in(1,2):save(f'crash_light_{i}',mix((B(['metal_hit_04','metal_hit_05'][i-1]),.8,0),(sac(f'crash_light_{i}'),.16,.02)),0)
save('glass',mix((B('glass_breaking_05'),1,0),(B('glass_falling_03'),.5,.2)),0)
save('scrape',loop(load('snd/grind_metal.wav'),.3),1);save('skid',loop(load('snd/tires_squal_loop.wav'),.3),1)
for k,n in dict(roll='tyre_roll',wind='wind',town='ambient_town',sea='ambient_sea',horn='horn_car',horn_truck='horn_truck',passby='passby',pump='pump').items():save(k,N(n),1)
save('rain',loop(load('snd/rain_on_window_loop.wav',0,8)),1);save('birds',loop(hp(load('snd/park_ambience_birds.wav',40,58),180),1.2),1);save('night',loop(load('snd/cricketsounds090613.wav',2,14),1.),1)
save('start',load('snd/engine_start_up_01.wav'),0);save('tick',load('snd/j1987_blinkers_click1.wav'),0);save('tock',load('snd/j1987_blinkers_click2.wav'),0)
# Araçtan inince: OpenGameArt CC0 kayıtları (S/snd2: github.com/zuujis-cc0/opengameart-sound-effect-10..12, dosya adı "depo_ad") + Neon'un tarifiyle sentez.
# db: oyundaki tepe (Neon). Dosyaya 3 dB (ses ayarı .7) + ek yazılır: ek, oyunun play'e verdiği kazancı karşılar (çoğu .5-.6 -> 5 dB, adımlar .26-.42 -> 9 dB)
R=np.random.default_rng(7);T=lambda d:np.arange(int(d*SR))/SR;nz=lambda d:R.standard_normal(int(d*SR));Z=lambda k,a=0,b=1e9:load('snd2/'+k,a,b)
bp=lambda x,a,b:hp(lp(x,b),a)
md=lambda d,*l:sum(g*np.sin(2*np.pi*f*T(d))*np.exp(-T(d)*1e3/t) for f,t,g in l) # sönümlü modlar (Hz, ms, kazanç)
def ar(x,a,r): # giriş ve çıkış rampası, sn
    t=np.arange(len(x))/SR;return x*np.clip(t/a,0,1)*np.clip((len(x)/SR-t)/r,0,1)**1.5
def cut(x): # baştaki sessizliği at, tepkiyi gecikmesiz yap
    return x[max(0,np.argmax(abs(x)>abs(x).max()*.06)-int(.004*SR)):]
def sweep(d,fs,q): # merkez frekansı gezen bant süzgeci
    x=nz(d);t=T(d);f=np.interp(t,np.linspace(0,d,len(fs)),fs);o=np.zeros(len(x));l=b=0.
    for i in range(len(x)):
        w=2*np.sin(np.pi*f[i]/SR);l+=w*b;b+=w*(x[i]-l-b/q);o[i]=b
    return o
put=lambda k,x,db,lo=0,ek=5:save(k,x if lo else ar(x,.001,.03),lo,min(.95,10**((db+3+ek)/20)))
CO=load('snd/door_opening.wav');CC=load('snd/door_closing.wav')
put('door_open',cut(CO),-14)
put('door_close',mix((cut(CC),1,0),(md(.3,(58,55,1),(92,55,.8),(145,45,.4)),.55,.02)),-7)
put('trunk_open',mix((cut(Z('10_UnlockDoor.ogg')),.8,0),(Z('12_mechanical_clicks-04.flac'),.5,.01),(ar(sweep(.7,[2200,1100],3),.08,.5),.22,.12),(Z('10_spring_05.ogg'),.2,.05)),-15)
put('trunk_close',mix((cut(Z('10_slam_02.ogg')),1,0),(cut(CC),.6,.015),(md(.36,(72,70,1),(130,70,.6)),.45,.01),(Z('10_metal_sheet_05.ogg'),.12,.04)),-8)
put('hood_open',mix((cut(Z('10_DoorOpen.ogg')),.8,0),(Z('10_spring_05.ogg'),.45,.04),(lp(Z('10_metal_sheet_05.ogg'),1500),.3,.05),(ar(bp(nz(.35),700,1800),.07,.28),.12,.15)),-14)
put('hood_close',mix((cut(Z('10_metal_slam_01.ogg')),1,0),(lp(Z('10_metal_sheet_05.ogg'),1800),.4,.03),(md(.4,(65,60,1),(115,60,.7),(195,110,.25),(340,100,.15)),.5,0)),-6)
t=T(1.8);f=np.interp(t,[0,.18,1.55,1.8],[90,150,180,95]);ph=2*np.pi*np.cumsum(f*(1+.012*np.sin(t*41)))/SR
put('sunroof',mix((ar(np.sin(ph)+.5*np.sin(2*ph)+.35*np.sin(3*ph)+.12*np.sin(11*ph),.12,.2),.6,0),(ar(bp(nz(1.8),900,2400)*(1+.4*np.sin(ph/5)),.15,.2),.5,0),(Z('10_switch_01.ogg'),.4,0),(lp(Z('10_switch_02.ogg'),900),.5,1.6)),-20)
for i,(a,b) in enumerate([('StoneL1','SandL1'),('StoneR1','SandR1'),('StoneL2','SandR3')],1):
    put(f'step_road_{i}',mix((lp(cut(Z(f'11_Fantozzi-{a}.flac')),3800),1,0),(md(.16,(85+i*6,25,1),(170,18,.4)),.55,0)),-18,ek=9)
    put(f'step_grass_{i}',ar(mix((lp(cut(Z(f'11_Fantozzi-{b}.flac')),3200),.7,0),(cut(Z(f'11_leaves0{i%2+1}.ogg')),.5,.015),(md(.2,(75+i*5,35,1)),.5,0)),.01,.08),-20,ek=9)
put('air_hiss',loop(hp(Z('11_compressed-air-spray-02.wav',.35,1.75),1500),.2),-14,1)
g=loop(Z('12_generator_loop.wav',4,6.4),.4);n=len(g);t=np.arange(n)/SR;c=round(24*n/SR)*SR/n;u=(t*c)%1 # piston tam sayıda döner, dikişte tık olmaz
put('compressor',g/abs(g).max()*.6+.45*np.exp(-u*9)*np.sin(2*np.pi*u*5)+eq(R.standard_normal(n),lambda F:(F>800)*(F<2200))*.10*(.4+np.exp(-u*6)),-14,1,4)
put('pour',loop(lp(hp(Z('10_loop_water_01.ogg'),250),6000),.4),-11,1)
put('pickup',mix((Z('10_paper_02.ogg',.08,.34),.8,.02),(lp(cut(Z('11_cloth-pouch-shake-02.wav')),2500),.5,0)),-17)
put('place',mix((lp(cut(Z('10_wood_slam_04.ogg')),1400),1,0),(md(.26,(110,45,1),(160,40,.5),(260,30,.3)),.6,0),(Z('10_paper_04.ogg',.1,.45),.35,.03)),-14)
nt=lambda f,d:md(.5,(f,d,1),(2*f,d*.6,.3),(3*f,d*.25,.08))
put('msg',mix((nt(698.5,95),.7,0),(nt(1046.5,190),1,.11),(bp(nz(.006),3000,6000),.15,0)),-13)
put('warn',mix(*[(md(.45,(880,130,1),(1320,110,.5),(2640,50,.08)),g,t) for g,t in((1,0),(.9,.22))]),-15)
put('bell',mix((cut(Z('11_bell_ding2.wav')),1,0),(cut(Z('11_bell_ding2.wav')),.45,.14)),-12,ek=0)
put('belt',mix((ar(bp(nz(.07),2500,5500),.03,.02),.2,0),(cut(Z('10_UnlockDoor.ogg')),.6,.05),(cut(Z('11_belt-buckle-05.wav')),.7,.05),(md(.08,(650,25,1)),.35,.08)),-13)
put('coin',cut(Z('10_item_coins_03.ogg')),-13)
put('yawn',ar(lp(cut(Z('10_yawn2.wav',1.5)),6000),.03,.4),-17);put('shutter',cut(Z('10_Camera_01.wav')),-14);put('clap',mix((cut(Z('10_Hand_Clap_02.wav')),1,0),(cut(Z('10_Hand_Clap_01.wav')),.9,.27)),-11)
open('snd/list.json','w').write(json.dumps(L))
