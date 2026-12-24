# musique originale de la démo, 30 s, 120 à la minute : guitares pincées, basse, grelots, percussions légères
import numpy as np, wave, sys
R=44100; N=R*30; L=np.zeros(N+R*3); D=np.zeros(N+R*3); rng=np.random.default_rng(25)
def met(t,s,v,p=0.0):
    i=int(t*R); s=s[:len(L)-i]; L[i:i+len(s)]+=s*v*(1-p)**.5; D[i:i+len(s)]+=s*v*(1+p)**.5
f=lambda m:440*2**((m-69)/12)
def corde(m,d=.7,am=.996):
    n=int(R/f(m)); b=rng.uniform(-1,1,n); b=(b+np.roll(b,1)+np.roll(b,2))/3; k=int(d*R)//n+1; o=[]
    for _ in range(k): o.append(b); b=am*.5*(b+np.roll(b,1))
    s=np.concatenate(o)[:int(d*R)]; return s*np.linspace(1,0,len(s))**.5
def cloche(m,d=1.2):
    t=np.arange(int(d*R))/R; return sum(a*np.sin(2*np.pi*f(m)*h*t)*np.exp(-t*q) for h,a,q in[(1,1,4),(2.76,.4,7),(5.4,.2,11)])
def basse(m,d=.42):
    t=np.arange(int(d*R))/R; return (np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t))*np.exp(-t*4)*np.minimum(1,t*200)
def caisse():
    t=np.arange(int(.25*R))/R; return np.sin(2*np.pi*(50*t+90*(1-np.exp(-t*28))/28))*np.exp(-t*14)
def bruit(d,q):
    t=np.arange(int(d*R))/R; b=rng.normal(size=len(t)); return np.diff(np.diff(b,prepend=0),prepend=0)*np.exp(-t*q)
def grelot():
    t=np.arange(int(.16*R))/R; return sum(np.sin(2*np.pi*h*t+h) for h in(5200,6100,7350,8400,9700))*np.exp(-t*28)*np.minimum(1,t*500)
A={'C':(48,[60,64,67,72]),'F':(41,[60,65,69,72]),'G':(43,[59,62,67,71]),'Am':(45,[60,64,69,72])}
suite=['Am','G','C','F','C','F','G','Am','F','C','G','C','G','C','C']
mel=[[76,None,79,76,None,74,72,None],[74,None,77,74,None,72,71,None],[72,76,79,None,84,None,79,None],[81,None,77,None,79,77,76,None]]
for b,ac in enumerate(suite):
    t0=b*2.; ba,n=A[ac]; tension=b in(0,1,7,8); calme=b==14
    for k,g in enumerate([0,2,1,3,2,1,3,2]):                    # guitare en contretemps, façon rumba
        if calme and k>0: break
        met(t0+k*.25,corde(n[g]+12),.34,-.4); 
        if not tension: met(t0+k*.25+.125,corde(n[(g+2)%4]+12,.4),.18,.45)
    if calme:
        for i,m in enumerate([60,64,67,72,76]): met(t0+i*.05,corde(m,1.8,.999),.4,(i-2)*.2)
        met(t0,cloche(84,2),.12); met(t0,caisse(),.6); met(t0,basse(36,1),.5); continue
    for k,d in((0,0),(1.5,7),(2,0),(3,12 if b%2 else 7)): met(t0+k*.5,basse(ba+(d if ba+d<56 else 0)),.42)
    for k in range(4):
        met(t0+k*.5,caisse(),.55 if k%2==0 else .3)
        if not tension and k%2: met(t0+k*.5,bruit(.12,40),.05,.2)
    for k in range(8): met(t0+k*.25,grelot(),.035 if k%2 else .06,.3)
    for k in range(16): met(t0+k*.125,bruit(.04,110),.02 if k%4 else .035,-.3)
    if not tension:
        for k,m in enumerate(mel[b%4]):
            if m: 
                m=min(n,key=lambda q:abs((q+12)-m) if k%4==0 else 99+0*q)+12 if k%4==0 else m
                met(t0+k*.25,cloche(m+12,.8),.075,.1)
for t in(4,8,14,18,22,26): # petit élan avant chaque changement de plan
    d=.5; x=np.arange(int(d*R))/R; s=rng.normal(size=len(x)); s=np.convolve(s,np.ones(12)/12,'same')*(x/d)**3; met(t-d,s,.28)
M=np.stack([L,D],1)[:N]; M[-int(.6*R):]*=np.linspace(1,0,int(.6*R))[:,None]; M=np.tanh(M/np.abs(M).max()*1.6)*.8
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((M*32767).astype('<i2').tobytes());w.close();print('ok',np.abs(M).max(),(M**2).mean()**.5)
