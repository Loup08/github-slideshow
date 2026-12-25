# python atelier/planche.py : assemble les portraits pris par essais/tetes.js ($S/v/tt_*.jpg) en img/combattants.webp, dans l'ordre de js/combattants.js
import re,os
from PIL import Image
S=os.environ.get('S','/tmp/essais'); R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); L=re.findall(r"\{ id: '(\w+)', nom:",open(R+'/js/combattants.js').read()); w,h=180,270; P=Image.new('RGB',(w*len(L),h))
for i,n in enumerate(L):
    im=Image.open(f'{S}/v/tt_{n}.jpg').convert('RGB'); W,H=im.size; k=H*.86; x=W/2-k*w/h/2; P.paste(im.crop((int(x),0,int(x+k*w/h),int(k))).resize((w,h),Image.LANCZOS),(i*w,0))
P.save(R+'/img/combattants.webp',quality=82,method=6); print(len(L),P.size,os.path.getsize(R+'/img/combattants.webp'))
