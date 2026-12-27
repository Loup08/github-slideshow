"""Ce qu'on bâtit soi-même sur le vaisseau : murs, étage, escalier, toits, machines, meubles.
PH=… SORTIE=… python batir.py      Repère Blender : z en haut. Dans le jeu : (x, z, -y). Une dalle fait 1,6 m, un étage 2 m."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from pieces import *
import pieces
ET = 2.0; CO = (.62, .47, .28, 1); RO, IV, BL = (.60, .075, .035, .4), (.86, .76, .58, .4), (.05, .12, .13, .4); BRQ = (.50, .22, .14, .65); FEU = (1, .34, .07, .2)
rnd = pieces.rng.uniform
# --- structure ---
def poteau(): bo(0, 0, ET/2-.03, .13, .13, ET-.02, B2, 'z', .02)
def etage():                         # dessus à z = 0
    for i in range(5): bo(-.64+.32*i, 0, -.03, .312, 1.59, .06, B3 if i % 2 else (.78, .55, .33, .75))
    for y in (-.74, 0, .74): bo(0, y, -.11, 1.59, .10, .11, B2, 'x')
def escalier():                      # monte vers +y, sur deux dalles
    n = 9
    for i in range(n): z = ET*(i+1)/n; y = -1.6+3.2*(i+.5)/n; bo(0, y, z-.03, 1.24, 3.2/n+.05, .06, B3 if i % 2 else (.78, .55, .33, .75), 'x')
    for s in (-1, 1):
        a = math.atan2(ET, 3.2); bo(s*.66, 0, ET/2+.02, .08, 3.72, .24, B2, 'y', rx=a)
        for y in (-1.45, 0, 1.45): z = (y+1.6)/3.2*ET; bo(s*.66, y, z+.40, .07, .07, .92, B2, 'z')
        tu([(s*.66, -1.45, .94), (s*.66, 0, ET/2+.82), (s*.66, 1.45, ET+.76)], .032, B1, 7); tu([(s*.66, -1.45, .55), (s*.66, 0, ET/2+.42), (s*.66, 1.45, ET+.36)], .016, CO, 5)
def cadre(): bo(0, 0, .05, 1.52, .11, .10, B2, 'x'); bo(0, 0, 1.92, 1.52, .11, .12, B2, 'x')
def planches(trou):
    for i in range(6):
        x = -.625+.25*i
        for a, b in trou(x): bo(x, 0, (a+b)/2, .244, .05, b-a, B1 if i % 2 else (.70, .47, .28, .75), 'z')
def mur(): cadre(); planches(lambda x: [(.10, 1.87)]); [bo(0, s*.036, z, 1.5, .03, .09, B2, 'x') for s in (-1, 1) for z in (.55, 1.42)]
def fenetre():
    cadre(); planches(lambda x: [(.10, .82), (1.56, 1.87)] if abs(x) < .5 else [(.10, 1.87)]); 
    for z in (.82, 1.56): bo(0, 0, z, 1.10, .13, .07, B2, 'x')
    for x in (-.52, .52): bo(x, 0, 1.19, .07, .12, .74, B2, 'z')
    bo(0, 0, 1.19, .035, .04, .70, B3, 'z'); bo(0, 0, 1.19, .98, .04, .035, B3, 'x')
    for s in (-1, 1): bo(s*.665, .055, 1.19, .24, .035, .70, (.055, .13, .13, .75), 'z'); bo(s*.665, -.055, 1.19, .24, .035, .70, (.055, .13, .13, .75), 'z')
    bo(0, .15, .74, .96, .17, .14, B2, 'x'); bo(0, .15, .812, .88, .11, .02, (.07, .045, .03, 1), 'x')
    for i in range(9): x = -.38+.095*i; h = rnd(.07, .15); tu([(x, .15, .81), (x+rnd(-.02, .02), .15+rnd(-.03, .05), .81+h)], .008, (.10, .24, .05, 1), 4); caillou((x, .16+rnd(-.02, .03), .83+h), .034, [(.72, .12, .08, 1), (.92, .74, .26, 1), (.86, .80, .74, 1)][i % 3], sub=1)
def porte():
    cadre_ = bo(0, 0, 1.92, 1.52, .11, .12, B2, 'x')
    for s in (-1, 1): bo(s*.665, 0, .94, .21, .05, 1.86, B1, 'z'); bo(s*.555, 0, .84, .08, .13, 1.68, B2, 'z')
    for x in (-.375, -.125, .125, .375): bo(x, 0, 1.78, .244, .05, .18, B1, 'z')
    bo(0, 0, 1.69, 1.18, .14, .08, B2, 'x'); bo(0, 0, .012, 1.05, .16, .025, B2, 'x')
    for s in (-1, 1): tu([(0, s*.05, 1.80), (0, s*.17, 1.83), (0, s*.17, 1.77)], .010, NO, 5); lanterne(0, s*.17, 1.44, .52)
def toit():                          # posé à z = 0 : tuiles de bois peint
    for y in (-.74, 0, .74): bo(0, y, -.06, 1.59, .10, .10, B2, 'x')
    bo(0, 0, .005, 1.59, 1.59, .03, B2, 'x')
    for j in range(5):
        for i in range(6): x = -.665+.266*i+(.0 if j % 2 else .0); k = rnd(.75, 1.15); bo(x, -.64+.32*j, .045+rnd(0, .008), .258, .36, .035, (.40*k, .085*k, .045*k, .75), 'y', .008, rx=-.075)
def auvent():
    for s in (-1, 1): tu([(-.79, s*.74, -.02), (.79, s*.74, -.02)], .03, B2, 6); tu([(s*.74, -.79, -.02), (s*.74, .79, -.02)], .03, B2, 6)
    n = 16; P = [[(x, y, .015+.24*math.sqrt(max(0, sin(pi*(x/1.56+.5))*sin(pi*(y/1.56+.5))))) for y in np.linspace(-.78, .78, 11)] for x in np.linspace(-.78, .78, n+1)]
    for b in range(8): drap(P[b*2:b*2+3], RO if b % 2 else IV, 80)
    for s in (-1, 1):                # lambrequin
        for b in range(8):
            x0 = -.78+.195*b; drap([[(x0+.195*u, s*.785, .015-t*(.09+.07*sin(pi*u))) for u in np.linspace(0, 1, 6)] for t in (0, .5, 1)], RO if b % 2 else IV); drap([[(s*.785, x0+.195*u, .015-t*(.09+.07*sin(pi*u))) for u in np.linspace(0, 1, 6)] for t in (0, .5, 1)], RO if (b < 1 or b > 6) else IV if b % 2 else RO)
# --- machines ---
def baliste(): T([(0, 0), (.30, 0), (.28, .06), (.13, .11), (.09, .16)], 16, col=B2); bo(0, 0, .42, .14, .14, .66, B2, 'z', .03); [tu([(cos(a)*.27, sin(a)*.27, .06), (cos(a)*.06, sin(a)*.06, .55)], .028, B1, 6) for a in np.arange(4)*pi/2+pi/4]; T([(.0, .72), (.11, .72), (.12, .78), (.0, .80)], 14)
def baliste_tete():                  # tire vers +y, tourne autour de l'origine
    bo(0, .12, .10, .13, 1.05, .11, B1, 'y', .02); bo(0, .12, .165, .04, 1.0, .03, LA, 'y'); T([(0, -.06), (.07, -.05), (.07, .06), (0, .07)], 12)
    for s in (-1, 1): tu([(0, .54, .13), (s*.26, .60, .14), (s*.50, .50, .14), (s*.64, .30, .14)], [.045, .04, .03, .016], B2, 7); tu([(s*.63, .31, .14), (0, -.10, .185)], .007, IV[:3]+(1,), 4); T([(0, 0), (.045, 0), (.045, .05), (0, .05)], 8, (s*.26, .60, .16))
    tu([(0, -.12, .20), (0, .66, .20)], .016, B3, 6); o = T([(0, .14), (.035, 0), (0, 0)], 6, col=NO); o.data.transform(Matrix.Translation((0, .64, .20)) @ Matrix.Rotation(-pi/2, 4, 'X')); [tu([(s*.07, -.40, .07), (s*.12, -.52, .04)], .018, NO, 5) for s in (-1, 1)]
def helice():                        # au bord y = +.8, moteur dehors, axe le long de x
    for s in (-1, 1): bo(s*.22, 1.02, .20, .09, .95, .09, B2, 'y'); tu([(s*.22, .72, -.20), (s*.22, 1.38, .14)], .03, NO, 6)
    o = T([(0, -.52), (.10, -.50), (.17, -.38), (.205, -.15), (.205, .18), (.17, .36), (.08, .48), (0, .50)], 20); o.data.transform(Matrix.Translation((0, 1.42, .40)) @ Matrix.Rotation(pi/2, 4, 'Y'))
    for x in (-.30, 0, .30): o = T([(.17, -.02), (.222, -.02), (.222, .02), (.17, .02)], 20, col=B2 if x else NO); o.data.transform(Matrix.Translation((x*.8, 1.42, .40)) @ Matrix.Rotation(pi/2, 4, 'Y'))
    tu([(.08, 1.42, .60), (.08, 1.42, .86), (.02, 1.34, .94)], .035, LA, 8); tu([(0, .8, .30), (0, 1.0, .46), (0, 1.24, .42)], .03, LA, 7); T([(0, 0), (.05, 0), (.05, .02), (0, .02)], 12, (-.12, 1.42, .60))
def pale_hel():                      # tourne autour de x
    o = T([(0, .14), (.06, .09), (.08, 0), (0, -.04)], 12); o.data.transform(Matrix.Rotation(pi/2, 4, 'Y'))
    for k in range(4):
        R = Matrix.Rotation(k*pi/2, 3, 'X'); drap([[R @ Vector((.09*q*(1-t*.6)+.02, (.05+.10*sin(pi*min(1, t*1.1)))*q, .04+.60*t)) for q in np.linspace(-1, 1, 5)] for t in np.linspace(0, 1, 7)], (.42, .27, .16, .75)); drap([[R @ Vector((.09*q*.5+.024, .07*q, .56+.06*t)) for q in (-1, 0, 1)] for t in (0, 1)], (1, 1, 1, .5))
def ballonnet():
    T([(0, 0), (.27, 0), (.25, .06), (.12, .10), (.10, .30), (.19, .34), (.19, .38), (0, .39)], 16, col=B2); [tu([(.115*cos(a), .115*sin(a), z) for a in np.linspace(0, 2*pi, 15)], .018, CO, 5) for z in (.14, .175, .21, .245)]
    tu([(0, 0, .38), (.01, .01, 1.12)], .013, CO, 5); T([(0, -.03), (.10, -.03), (.12, .03), (.05, .05)], 14, (.0, .0, 1.15)); N = 8; A = np.linspace(0, 2*pi, 41); pr = ((.05, 1.18), (.15, 1.24), (.36, 1.48), (.52, 1.80), (.56, 2.06), (.50, 2.32), (.32, 2.54), (.12, 2.64), (0, 2.65))
    P = [[(r*(1+.05*abs(sin(a*N/2)))*cos(a), r*(1+.05*abs(sin(a*N/2)))*sin(a), z) for a in A] for r, z in pr]; g = grille(P); C = np.array([RO if int(a/(2*pi)*N) % 2 else IV for _ in P for a in A]); objet('b', *g, 'x', 'sommets', True, None, C, 60)
    for a in np.arange(4)*pi/2: tu([(cos(a)*.10, sin(a)*.10, 1.17), (cos(a)*.40, sin(a)*.40, 1.50)], .008, CO, 4)
def four():
    for j in range(4):
        for i in range(8):
            a = (i+(j % 2)*.5)*pi/4
            if j < 2 and abs(math.atan2(sin(a+pi/2), cos(a+pi/2))) < .5: continue
            k = rnd(.8, 1.15); bo(cos(a)*.36, sin(a)*.36, .10+.17*j, .13, .29, .16, (BRQ[0]*k, BRQ[1]*k, BRQ[2]*k, .65), 'y', .02, rz=a)
    T([(.0, .0), (.30, 0), (.30, .66)], 16, col=(.10, .06, .05, 1)); T([(.46, .68), (.44, .74), (.33, .90), (.16, 1.0), (.13, 1.02), (0, 1.02)], 20, col=BRQ); T([(.10, .98), (.10, 1.50), (.14, 1.50), (.14, 1.56), (.0, 1.56)], 12, col=NO)
    drap([[(x, -.335-.02*z, z*.34+.03) for x in np.linspace(-.13, .13, 4)] for z in (0, .5, 1)], FEU); bo(0, -.40, .40, .42, .12, .08, B2, 'x'); [bo(-.30+.12*i, -.62+.02*i, .05+.0*i, .10, .34, .09, B1, 'y', rz=.1*i) for i in range(3)]
def chaudiere():
    for a in np.arange(4)*pi/2+pi/4: tu([(cos(a)*.27, sin(a)*.27, 0), (cos(a)*.25, sin(a)*.25, .20)], .04, NO, 7)
    T([(0, .14), (.28, .15), (.33, .22), (.33, .92), (.28, 1.02), (.14, 1.09), (0, 1.10)], 26)
    for z in (.27, .60, .88): T([(.32, z-.025), (.352, z-.02), (.352, z+.02), (.32, z+.025)], 26, col=NO)
    o = T([(0, .05), (.11, .05), (.135, .03), (.135, 0)], 18, col=NO); o.data.transform(Matrix.Translation((0, -.32, .43)) @ Matrix.Rotation(pi/2, 4, 'X')); o = T([(0, .055), (.075, .055)], 14, col=FEU); o.data.transform(Matrix.Translation((0, -.325, .43)) @ Matrix.Rotation(pi/2, 4, 'X'))
    o = T([(0, .035), (.06, .035), (.075, .02), (.075, 0)], 16, col=(.86, .82, .70, 1)); o.data.transform(Matrix.Translation((.05, -.32, .76)) @ Matrix.Rotation(pi/2, 4, 'X')); tu([(0, 0, 1.08), (0, 0, 1.62), (0, .06, 1.72)], [.075, .07, .09], NO, 10); tu([(.30, 0, .8), (.45, 0, .8), (.45, 0, .1), (.45, .1, .02)], .035, LA, 8); T([(0, 0), (.06, 0), (.06, .02), (0, .02)], 10, (.45, 0, .86))
def treuil():
    for s in (-1, 1): bo(s*.36, 0, .36, .09, .13, .72, B2, 'z'); bo(s*.36, 0, .05, .11, .80, .10, B2, 'y'); tu([(s*.36, -.34, .10), (s*.36, 0, .55)], .032, B1, 6); tu([(s*.36, .34, .10), (s*.36, 0, .55)], .032, B1, 6)
    o = T([(0, -.42), (.045, -.42), (.045, .42), (0, .42)], 10, col=LA); o.data.transform(Matrix.Translation((0, 0, .60)) @ Matrix.Rotation(pi/2, 4, 'Y')); o = T([(0, -.27), (.20, -.27), (.20, -.23), (.10, -.22), (.10, .22), (.20, .23), (.20, .27), (0, .27)], 18, col=B1); o.data.transform(Matrix.Translation((0, 0, .60)) @ Matrix.Rotation(pi/2, 4, 'Y'))
    N = 9*12; tu([(-.20+.40*i/N, .125*sin(i*pi/6), .60+.125*cos(i*pi/6)) for i in range(N+1)], .024, CO, 5); tu([(.42, 0, .60), (.48, 0, .60), (.48, 0, .84), (.62, 0, .84)], .018, NO, 6); T([(0, .0), (.06, .03), (.05, .10), (0, .20)], 6, (0, 0, .82), (.20, .85, .95, .2)); T([(0, 0), (.07, 0), (.085, .04), (.0, .03)], 10, (0, 0, .79)); bo(0, 0, .755, .84, .11, .07, B2, 'x')
def paratonnerre():
    T([(0, 0), (.24, 0), (.22, .06), (.09, .10)], 14); bo(0, 0, .55, .12, .12, .95, B2, 'z', .02); tu([(0, 0, .9), (0, 0, 2.5)], [.035, .022], LA, 8); T([(0, -.08), (.075, -.03), (.075, .03), (0, .08)], 14, (0, 0, 2.52)); tu([(0, 0, 2.58), (0, 0, 3.0)], [.014, .002], LA, 6); [tu([(0, 0, 2.34), (cos(a)*.20, sin(a)*.20, 2.46), (cos(a)*.24, sin(a)*.24, 2.66)], [.012, .010, .002], LA, 5) for a in np.arange(4)*pi/2]
    [T([(.03, z-.02), (.085, z-.01), (.085, z+.01), (.03, z+.02)], 14, col=(.80, .86, .82, 1)) for z in (1.1, 1.2, 1.3)]; tu([(.05, 0, 1.0), (.09, .06, .6), (.08, .10, .08)], .010, LA, 5); T([(0, -.05), (.035, 0), (0, .05)], 6, (0, 0, 2.52), (.35, .80, 1, .2))
def longuevue():
    for a in np.arange(3)*2*pi/3+pi/2: tu([(cos(a)*.34, sin(a)*.34, 0), (cos(a)*.04, sin(a)*.04, .86)], .026, B2, 6)
    T([(0, 0), (.06, 0), (.07, .05), (.04, .10), (0, .12)], 12, (0, 0, .84)); R = Matrix.Translation((0, 0, 1.03)) @ Matrix.Rotation(-pi/2+.22, 4, 'X')
    for pr, c in (([(0, -.42), (.035, -.42), (.045, -.38), (.035, -.36), (.035, -.10)], LA), ([(.048, -.12), (.055, -.10), (.055, .18), (.048, .20)], (.40, .09, .05, 1)), ([(.055, .18), (.075, .19), (.075, .52), (.09, .54), (.09, .60), (.07, .60), (0, .57)], LA)): o = T(pr, 16, col=c); o.data.transform(R)
# --- déco ---
def brasero():
    for a in np.arange(3)*2*pi/3: tu([(cos(a)*.30, sin(a)*.30, 0), (cos(a)*.20, sin(a)*.20, .26), (cos(a)*.27, sin(a)*.27, .52)], .018, NO, 6)
    T([(0, .26), (.14, .28), (.25, .38), (.29, .50), (.31, .50), (.30, .47), (.27, .47)], 18, col=NO); T([(.27, .43), (.15, .47), (0, .48)], 14, col=(.8, .20, .04, .2))
    for i in range(7): a = i*.9; r = .05+.022*i; caillou((cos(a)*r, sin(a)*r, .48), .055, (.05, .04, .04, 1) if i % 2 else FEU, g=i, sub=1)
    tu([(-.15, -.08, .50), (.12, .10, .56)], .03, B2, 6); tu([(.14, -.10, .50), (-.10, .10, .57)], .03, B2, 6)
def lit():
    for x in (-.38, .38):
        for y in (-.68, .68): bo(x, y, .27 if y < 0 else .42, .09, .09, .54 if y < 0 else .84, B2, 'z')
    for s in (-1, 1): bo(s*.38, 0, .24, .07, 1.36, .15, B1, 'y')
    bo(0, -.68, .34, .72, .05, .28, B1, 'x'); bo(0, .68, .54, .72, .05, .46, B1, 'x'); bo(0, 0, .30, .70, 1.32, .16, (.84, .78, .64, .4), 'y', .05); bo(0, .47, .42, .52, .28, .11, (.90, .86, .76, .4), 'x', .05)
    drap([[(x, -.66+.86*t, .415+.012*sin(t*8+x*5)*(1-abs(x)*1.6)-(.20*max(0, abs(x)-.345)/.06 if abs(x) > .345 else 0)) for x in (-.405, -.375, -.345, -.2, 0, .2, .345, .375, .405)] for t in np.linspace(0, 1, 9)], RO); drap([[(x, .20+.10*t, .432+.006*t-(.20*max(0, abs(x)-.345)/.06 if abs(x) > .345 else 0)) for x in (-.408, -.378, -.345, 0, .345, .378, .408)] for t in (0, 1)], IV)
def banc():
    for i in range(3): bo(0, -.13+.13*i, .42, 1.30, .12, .045, B3 if i % 2 else B1, 'x')
    for s in (-1, 1): bo(s*.52, 0, .20, .07, .34, .40, B2, 'z'); bo(s*.52, .20, .62, .06, .05, .52, B2, 'z', rx=-.10)
    for z in (.62, .78): bo(0, .19+(z-.5)*.10, z, 1.30, .035, .11, B1, 'x')
    bo(-.36, .06, .50, .30, .28, .10, RO, 'x', .04, rx=.12); bo(.34, .06, .50, .30, .28, .10, BL, 'x', .04, rx=.12)
def tapis():
    n = 21; m = 13; P = [[(-.74+1.48*i/(n-1), -.46+.92*j/(m-1), .018+.004*sin(i*1.3)*sin(j*.9)) for j in range(m)] for i in range(n)]; C = []
    for i in range(n):
        for j in range(m): b = min(i, n-1-i, j, m-1-j); l = abs(i-10)/2+abs(j-6); C.append(IV if b == 1 else RO if b == 0 or l > 6 else BL if l > 3.5 else (.80, .50, .14, .4) if l > 1.5 else RO)
    objet('t', *grille(P), 'x', 'sommets', True, None, np.array(C, float), 80)
    for s in (-1, 1):
        for k in range(14): y = -.43+.066*k; tu([(s*.74, y, .018), (s*.81, y+rnd(-.01, .01), .010)], .007, IV[:3]+(1,), 4)
def biblio():
    for s in (-1, 1): bo(s*.56, 0, .80, .06, .30, 1.60, B2, 'z')
    bo(0, .14, .80, 1.10, .03, 1.56, B1, 'x'); bo(0, 0, 1.62, 1.24, .36, .06, B2, 'x')
    for z in (.10, .48, .86, 1.24): bo(0, 0, z, 1.08, .28, .04, B1, 'x')
    for r, z in enumerate((.12, .50, .88, 1.26)):
        x = -.50
        while x < .46:
            w = rnd(.035, .07); h = rnd(.20, .30); k = int(rnd(0, 6))
            if rnd(0, 1) > .12: bo(x+w/2, .0+rnd(-.02, .02), z+h/2, w*.94, .19, h, [(.36, .07, .04, 1), (.07, .20, .22, 1), (.48, .32, .10, 1), (.14, .20, .09, 1), (.62, .54, .40, 1), (.22, .10, .16, 1)][k], 'z', .006)
            x += w+(.10 if rnd(0, 1) > .9 else .004)
    T([(0, 0), (.07, 0), (.06, .02), (.02, .05), (0, .05)], 12, (.30, -.02, 1.65)); caillou((.30, -.02, 1.80), .11, (.10, .28, .34, 1), sub=2, dur=0)
for n, f in [(k, globals()[k]) for k in 'poteau etage escalier mur fenetre porte toit auvent baliste baliste_tete helice pale_hel ballonnet four chaudiere treuil paratonnerre longuevue brasero lit banc tapis biblio'.split()]: piece(n, f, .7)
X = cuire(); print({k: len(v['p'])//3 for k, v in X.items()}, flush=True); sortir('batir', X)
