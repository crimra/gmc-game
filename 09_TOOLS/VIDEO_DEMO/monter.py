# montage de la démo 30 s : une image par trentième de seconde, 1080 x 1920
import sys,os,glob
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
S=sys.argv[1]; M=S+'/montage'; C=S+'/capture'; P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../04_GAMEPLAY/PROTOTYPE_WEB/assets/')
W,H=1080,1920; F=lambda t:ImageFont.truetype(P+'polices/LilitaOne-Regular.ttf',t)
OR,BRUN=(251,183,23),(42,28,16)
def liste(d): return sorted(glob.glob(d+'/*.jpg'))
p1,p2,p3,p4,a,b,c,fin=[liste(x) for x in(M+'/p1',M+'/p2',M+'/p3',M+'/p4',C+'/prise_a',C+'/prise_b',C+'/prise_c',C+'/fin2')]
def etire(l,n): return [l[min(len(l)-1,int(i*len(l)/n))] for i in range(n)]
piste=[('p',x) for x in p1[:120]]+[('p',x) for x in p2[:120]]
piste+=[('j',x) for x in a[62:152]]+[('j',x) for x in b[17:107]]            # 8 à 14 s : vrai jeu
piste+=[('p',x) for x in p3[:120]]
piste+=[('j',x) for x in c[-50:]]+[('c',C+'/carte/c1.jpg')]*70              # 18 à 22 s : capture, puis carte de score
piste+=[('p',x) for x in p4[:120]]+[('f',fin[min(79,int(i*79/119))]) for i in range(120)]
assert len(piste)==900,len(piste)
debuts=[i for i in range(900) if i==0 or piste[i][0]!=piste[i-1][0] or i in(120,)]+[330]
TX=[(.55,1.25,'HO HO HO !',1),(1.27,2.1,'ALERTE !',1),(2.12,4.35,'Tonton a volé\nle 25 décembre !',0),(4.75,7.6,'Un héros est\nsur ses traces !',0),
 (8.35,11.0,'Croque des\nbiscuits GMC',0),(11.02,13.8,'pour courir\nplus vite !',1),(14.4,17.8,'Attention,\nTonton est rusé !',0),(18.2,19.6,'Attrape-le !',1),(22.4,25.7,'À toi de\nsauver Noël !',0)]
def texte(g,t,x,y,s,coul,ep=None):
    f=F(s); g.multiline_text((x,y+s*.06),t,font=f,fill=BRUN,anchor='mm',align='center',stroke_width=ep or s//9,stroke_fill=BRUN,spacing=s*.12)
    g.multiline_text((x,y),t,font=f,fill=coul,anchor='mm',align='center',stroke_width=ep or s//9,stroke_fill=BRUN,spacing=s*.12)
def rebond(u): return 1 if u>=1 else 1+2.2*(u-1)**3+1.2*(u-1)**2
logo=Image.open(P+'leger/logo_gmc.webp').convert('RGBA')
def image(n):
    g,x=piste[n]; im=Image.open(x).convert('RGB').resize((W,H),Image.LANCZOS); t=n/30
    if g=='f': # 80 images étalées sur 4 s : fondu entre images voisines
        r=(n-780)*79/119; im=Image.blend(im,Image.open(fin[min(79,int(r)+1)]).convert('RGB').resize((W,H)),r-int(r))
    d0=max(d for d in debuts if d<=n); k=n-d0
    if g=='c': 
        z=1.06-.06*min(1,k/8)+.0006*k; im=im.resize((int(W*z),int(H*z)),Image.LANCZOS); l,h=(im.width-W)//2,(im.height-H)//2; im=im.crop((l,h,l+W,h+H))
    if g=='j': im=ImageEnhance.Brightness(im).enhance(1.12)
    if g=='f':
        v=Image.new('L',(1,H)); [v.putpixel((0,y),int(max(150*(1-y/760),min(215,215*(y-1250)/200) if y>1250 else 0,0))) for y in range(H)]
        im=Image.composite(Image.new('RGB',(W,H),(14,52,28)),im,v.resize((W,H)))
        u=min(1,k/10); e=max(.05,rebond(u)); l=logo.resize((int(360*e),int(360*e*logo.height/logo.width)),Image.LANCZOS); im.paste(l,((W-l.width)//2,330-l.height//2),l)
        q=ImageDraw.Draw(im)
        if k>5: texte(q,'RETROUVE LE 25',540,600,int(112*max(.1,rebond(min(1,(k-5)/9)))),OR)
        if k>12:
            z=1+.03*(1 if (k//12)%2 else 0); l2,h2=int(330*z),int(72*z); y=1440
            q.rounded_rectangle((540-l2,y-h2+14,540+l2,y+h2+14),26,fill=(20,14,8)); q.rounded_rectangle((540-l2,y-h2,540+l2,y+h2),26,fill=BRUN); q.rounded_rectangle((540-l2+9,y-h2+9,540+l2-9,y+h2-9),19,fill=(48,150,72)); texte(q,'JOUE MAINTENANT',540,y-2,int(72*z),'white',7)
        if k>20: texte(q,'retrouve-le-25-gmc.netlify.app',540,1580,58,'white',7); texte(q,'Gratuit, sur ton téléphone',540,1660,42,OR,5)
        if k>62: pass
    q=ImageDraw.Draw(im)
    for d,f,s,o in TX:
        if d<=t<f:
            u=min(1,(t-d)/.2); z=int((118 if o else 96)*max(.1,rebond(u))); texte(q,s,540,330 if d in(14.4,22.4) else 1580,z,OR if o else 'white')
    if g in'jf': q.text((540,1880),'Carte : © contributeurs OpenStreetMap',font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',24),fill=(255,255,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0))
    if k<4 and n>0: im=Image.blend(im,Image.new('RGB',(W,H),(255,244,214)),(.55,.35,.18,.07)[k]) # éclat au changement de plan
    im.save(M+'/sortie/%04d.jpg'%n,quality=93,subsampling=0)
if __name__=='__main__':
    os.makedirs(M+'/sortie',exist_ok=True); r=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(900)
    with Pool(6) as p: p.map(image,r,8)
    print(len(r))
