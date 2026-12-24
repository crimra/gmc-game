# mixage : narration placée phrase par phrase, musique baissée sous la voix, bruitages des plans animés
import numpy as np,wave,sys,os
M=sys.argv[1]; R=44100; N=30*R
def lire(f):
    b=open(f,'rb').read();c=b[b.find(b'fmt ')+10];i=b.find(b'data',b.find(b'fmt '));n=(len(b)-i-8)//(2*c)*2*c;return np.frombuffer(b[i+8:i+8+n],'<i2').astype(float).reshape(-1,c)/32768
v=lire(M+'/voix.wav')[:,0]; voix=np.zeros(N)
# coupes au creux du son le plus proche de chaque silence
def creux(t):
    z=[(np.abs(v[int((t+d)*R):int((t+d+.03)*R)]).mean(),t+d) for d in np.arange(-.22,.22,.01)]; return min(z)[1]
co=[0]+[creux(t) for t in(4.66,7.18,9.72,11.94,14.43,16.08)]+[len(v)/R]; print('coupes',[round(c,2) for c in co])
for (a,b),t in zip(zip(co,co[1:]),(.02,4.75,8.35,14.4,18.15,22.5,26.35)):
    s=v[int(a*R):int(b*R)].copy(); k=int(.012*R); s[:k]*=np.linspace(0,1,k); s[-k:]*=np.linspace(1,0,k); i=int(t*R); s=s[:N-i]; voix[i:i+len(s)]+=s; print(round(t,2),'>',round(t+len(s)/R,2))
voix*=.85/np.abs(voix).max()
e=np.convolve(np.abs(voix),np.ones(int(.25*R))/int(.25*R),'same'); baisse=1-.62*np.minimum(1,e/.03); 
mus=lire(M+'/musique.wav')[:N]; mix=mus*.5*baisse[:,None]+voix[:,None]
for i,t in((1,0),(2,4),(3,14),(4,22)):
    f=M+'/s%d.wav'%i
    if os.path.exists(f): x=lire(f)[:4*R]; x=x*np.minimum(1,np.linspace(0,40,len(x)))[:,None]*np.minimum(1,np.linspace(40,0,len(x)))[:,None]; mix[t*R:t*R+len(x)]+=x*.4*(.45+.55*baisse[t*R:t*R+len(x),None]); print('son',i,round(np.abs(x).max(),2))
mix=np.tanh(mix*1.15)*.74; print('niveau',np.abs(mix).max())
w=wave.open(M+'/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
