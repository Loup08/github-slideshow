"""Fabrique visages.js : les visages du REFLET (../reflet/pixel.js et film.js), isolés pour être posés dans TERMINUS. Usage : python tools/visages.py"""
import os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = open(R + "/../reflet/pixel.js").read(); f = open(R + "/../reflet/film.js").read()
i = f.index("function petit("); petit = f[i:f.index("function dos(", i)]
a = "  calque(()=>{forme(cx,y+17,"; assert petit.count(a) == 1; petit = petit.replace(a, "  if(0)calque(()=>{forme(cx,y+17,")  # la tête seule
c = "rect(cx-3,y+15,7,5,pe+2);"; assert petit.count(c) == 1; petit = petit.replace(c, "")
open(R + "/visages.js", "w").write("/* Fichier fabriqué par tools/visages.py, ne pas modifier à la main. VISAGE(grand, options) rend { l, h, cx, c, e } : couleurs (-1 = vide) et pixels lumineux. */\nconst VISAGE=(()=>{\n" + p + petit + """
return(grand,o)=>{C.fill(255);FX.fill(0);if(grand)portrait(54,10,{...o,corps:0});else petit(54,10,o);const l=108,h=grand?64:32,c=new Int16Array(l*h),e=new Uint8Array(l*h);for(let i=0;i<l*h;i++){c[i]=C[i]===255?-1:C[i];e[i]=FX[i]}return{l,h,cx:54,cy:10,c,e,COUL}}})();
""")
