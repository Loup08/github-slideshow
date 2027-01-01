import { VRAIS, gesteVrai, torsion, sur, preparer } from './corps.js';
// La gestuelle du mage : une chorégraphie par pouvoir, dans l'ordre de pouvoirs.js.
// Chaque temps s'écrit « durée brasDroit brasGauche torse jambes options ». Un point garde la pose d'avant, = copie l'autre bras en miroir.
// Options : * le sort part ici, ~ tient la pose tant que le sort canalise, s hauteur, v tours sur soi, f saltos, t tremblement.

// bras droit : épaule x y z, coude x y z, poignet
export const BRAS = {
  re: [0, 0, .25, -.35, 0, .1, 0], av: [-1.55, 0, .55, -.1, 0, 0, 0], pa: [-1.5, .1, .5, -.15, 0, 0, -1.1], pr: [-.7, .1, .45, -2, 0, 0, -.9], ha: [0, 0, -2.4, 0, 0, 0, 0], hv: [0, 0, -1.8, 0, 0, 0, -.3],
  co: [0, 0, -.96, 0, 0, 0, 0], cb: [0, 0, -.96, 0, 0, -1.5, 0], cd: [0, 0, -.96, 0, 0, 1.5, 0], ar: [.95, 0, .35, -.1, 0, 0, 0], ah: [.3, -.4, -1.2, .3, 0, -1.4, 0], fo: [-.9, .9, .5, -.2, 0, 0, 0],
  cr: [-.95, .75, .5, -1.7, 0, 0, 0], ci: [-1.5, .55, .5, -1.2, 0, 0, 0], te: [-1.3, -.5, .2, -2.3, 0, 0, 0], hm: [.3, 0, -.25, -.7, 0, 1.3, 0], cl: [-2.4, 0, .55, 0, 0, 0, 0], so: [-.7, 0, .55, 0, 0, 0, 0],
  ba: [0, 0, -.25, 0, 0, -.2, -.9], be: [-.8, .35, .5, -1.2, 0, 0, .3], pi: [-.8, .55, .5, -1.7, 0, 0, -.3], fl: [-.6, 0, .45, -2.2, 0, 0, 0], hg: [-1.4, -.65, .5, -.3, 0, 0, 0], tr: [0, -.4, -.96, 0, 2.3, 0, 0],
  cu: [0, .25, -.9, 0, 2.1, 0, 0], mo: [-1.1, .25, .4, -2.2, 0, 0, 0], ep: [-2.85, .25, .55, -.5, 0, 0, 0], eb: [-.75, .3, .55, -.05, 0, 0, 0], la: [-1.2, 1.25, .5, -.4, 0, 0, 0], ve: [-1.2, 0, .5, -.7, 0, 0, .9],
  q0: [-1.6, 0, .5, 0, 0, 0, 0], q1: [-1.5, -1.75, .5, -.55, 0, 0, 0], q2: [-1.45, 1.15, .5, -.20, 0, 0, 0], q3: [-2.85, -.55, .5, -.85, 0, 0, 0], q4: [-.55, .75, .5, -.12, 0, 0, 0], q5: [.45, -.75, .45, -.25, 0, 0, 0], q6: [-2.45, .85, .5, -.45, 0, 0, 0], q7: [-3.0, .10, .5, -1.0, 0, 0, 0], q8: [-.72, .10, .5, -.08, 0, 0, 0], q9: [-.35, -.55, .4, -1.75, 0, 0, 0], // coups d'arme : armés à droite, à gauche, en haut, en bas
  lo: [-.35, 0, .5, -.4, 0, 0, -.9], dc: [-3.35, 0, .55, -.6, 0, 0, 0], su: [-1, .45, .45, -2.35, 0, 0, 0], ae: [.25, 0, -.75, 0, 0, .15, .2], dg: [0, 0, -1.7, 0, 0, 0, 0], db: [0, 0, -.3, 0, 0, 0, 0], ds: [.5, 0, .5, -1.5, 0, 0, 0],
};
// bassin, buste, tête
export const TORSE = {
  d: [0, 0, 0, 0, 0, 0, 0, 0, 0], p: [.15, 0, 0, .35, 0, 0, -.3, 0, 0], P: [.35, 0, 0, .8, 0, 0, .2, 0, 0], r: [-.1, 0, 0, -.35, 0, 0, -.1, 0, 0], R: [-.15, 0, 0, -.6, 0, 0, -.45, 0, 0], g: [0, .3, 0, 0, .6, 0, 0, -.7, 0], h: [0, -.3, 0, 0, -.6, 0, 0, .7, 0],
  G: [.2, .5, 0, .35, .8, 0, 0, -.7, 0], H: [.2, -.5, 0, .35, -.8, 0, 0, .7, 0], i: [0, 0, -.12, 0, 0, -.4, 0, 0, .1], j: [0, 0, .12, 0, 0, .4, 0, 0, -.1], o: [.1, 0, 0, .5, 0, 0, .45, 0, 0], u: [0, 0, 0, -.15, 0, 0, -.6, 0, 0], n: [0, 0, 0, .1, 0, 0, .5, 0, 0], k: [0, 0, 0, .1, 0, .1, .1, .3, .4], l: [0, 0, 0, .1, 0, -.1, .1, -.3, -.4],
};
// cuisse gauche x z, tibia gauche, cuisse droite x z, tibia droit ; la hauteur du bassin s'en déduit
export const JAMBES = {
  d: [0, .05, 0, 0, -.05, 0], f: [-.8, .08, .8, .6, -.08, .3], F: [.6, .08, .3, -.8, -.08, .8], l: [-.45, .5, .55, -.45, -.5, .55], k: [-1.45, .1, 1.45, .15, -.1, 1.55], q: [.15, .1, 1.55, -1.45, -.1, 1.45], a: [-1.6, .25, 2.2, -1.6, -.25, 2.2], j: [0, 0, 0, -1.4, -.1, 1.8], J: [-1.4, .1, 1.8, 0, 0, 0],
  K: [.1, .05, .1, -1.7, -.05, .1], L: [-1.7, .05, .1, .1, -.05, .1], A: [-.1, 0, .1, 1.1, -.05, .3], t: [-1.5, .65, 2.3, -1.5, -.65, 2.3], v: [-.15, .06, .45, .1, -.06, .35], i: [0, -.06, 0, 0, .06, 0], g: [-1.3, .05, .2, 1.1, -.05, .5], s: [0, .65, 0, 0, -.65, 0], y: [-.35, .05, .7, -.35, -.05, .7], x: [-.25, -.22, .3, .2, .22, .1],
};
const TOUT = `
.10 pr re d d|.07 av re p d *|.22 ar re d d
.24 te mo R d|.09 ba = P a *|.25 mo re o y
.16 ar re h F|.10 av ar g f *|.22 fo re g f
.30 be = n d|.25 cl hm u d *|.35 cl re d j
.18 be re n d|.12 be mo p d *|.25 pa be d d
.15 pr = r d|.08 pa = p f *|.35 pa = p f
.14 cr re g d|.07 av ar h F *|.25 av ar h F t
.20 mo re k d|.15 cr = n d *|.40 cr = n d
.14 pr re h d|.08 av pr d d *|.10 pr av g d|.10 av pr h d|.2 av = p d
.14 cu = p y|.10 ds = P y|.10 cu = p y *|.10 ds = P y|.15 cu = k d
.20 lo = o a|.12 ha = u d *|.25 hv = d l
.12 ds = p a|.10 ha ar u v s.8 *|.30 co = p g s1.2|.2 re = o a
.20 tr av h l|.09 av tr g f *|.28 av ar g f
.15 fl = n l|.12 so fl p l|.12 fl so p l *|.35 hm = r d
.22 ve = p l|.25 cl = r l *|.35 cl = u l t
.16 so = P k|.14 ve = o k *|.35 cl = u k
.16 la re G F|.09 co ar h f *|.25 dg ar h f
.18 so hm n d|.14 ha hm d d *|.45 ha hm i j
.18 ha re u d|.08 so re P f *|.28 so ar p f
.25 so re o k|.20 be so k k *|.35 re be k k
.18 pr = r d|.12 hv = u d *|.22 ve = p d|.22 hv = d d
.22 ha = r l|.09 eb = P k *|.35 eb = P k t
.22 ds = h l|.12 pa = p l * ~|.25 pa = p l
.18 lo re o l|.16 fl hm d l *|.25 cl hm u l
.14 cr co g x v.3|.16 co cr h d v1 *|.30 co = d d v2
.18 cr = o l|.12 ci = d l *|.35 hg = d l
.22 lo = n k|.20 be = n k *|.40 cl = u k
.22 dc hm r J|.12 fo hm p f *|.35 re hm k d
.16 tr = d d|.14 co = d i v.5 *|.35 dg = u d v1
.28 dc = R l|.12 av = P f *|.40 ds = o y
.14 cl re h d|.08 av cl p F *|.10 cl av g f|.12 av cl h F|.2 hv = r d
.20 mo = o y|.12 cb = p l *|.45 ve = p l t
.18 so be p d|.16 co be n x v.5 *|.35 co be n d v1
.16 so re P f|.13 re so P F *|.16 so = P a|.3 ba = d d
.22 ar = r F|.14 la co g f *|.35 hg = p f
.20 lo = p k|.18 av = d k *|.35 co = u k
.12 ah re h F|.10 fo ah G f *|.10 re fo H F|.22 ba = o l
.16 cl re d d|.18 cu cl k d *|.30 cu cr k d v-1
.22 be = n d|.25 hv = u i s.25 *|.45 hv = u v s.45
.16 fl so d l|.14 so fl g l|.14 fl so h l *|.40 co = u d
.28 ve = P l|.30 fl = o l *|.40 ep = R l t
.20 dc av r J|.10 av ds p L *|.28 fo ds g f
.18 so = P q|.16 pr so o q *|.35 av hm d f
.24 ep = R d|.10 eb = P f *|.35 eb = P f
.22 cu = n d|.25 be = o l *|.40 hg = r l t
.15 cu = k j|.12 hv = u d s.4 *|.14 cu = l J|.14 hv = u s s.5|.2 re = d y
.30 so be P d|.35 cl be r d *|.45 ha be u d t
.25 co = d d|.30 pa = n d *|.50 ba = n d
.25 cl re u l|.25 ha hm R l *|.12 fo hm P F|.35 so hm p F
.20 pi = o a|.18 ci = n y *|.35 co = u l
.20 cr = o a|.10 ae = u l s.35 *|.40 dg = u l
.14 lo hm o l|.12 cl hm u l *|.12 hm lo o l|.14 hm cl u l|.2 ha = u d
.14 cb re p J|.10 so re P d *|.14 so cb p j|.10 so = P d|.3 hv = r l
.22 co = d d|.18 dg = u i s.2 *|.45 av = p i s.3|.2 av = p f
.24 ha = r j s.3|.10 eb = P a *|.20 eb = P a t|.3 ba = p l
.25 hm = u l|.25 fl hm u l *|.60 cb hm r l
.20 ve re p l|.14 ve ds r l * ~|.35 fl = R d
.16 so = P y|.14 ve = p a *|.35 co fl u k
.18 la co G l|.16 co la H l *|.18 la co G l|.25 co = d l
.28 lo = o a|.35 ha = u v s.4 *|.45 hv = u v s.7
.18 co re h x|.14 la ar G f v.5 *|.35 co ar h d v1
.22 ha = u l|.35 ba = o a *|.50 ba = P a t
.14 av ds g x|.12 ds av h x *|.25 av ds g x v.5|.2 re = d d v1
.16 fl so p l|.13 so fl p l|.13 fl so p l *|.13 co fl g d|.13 fl co h d|.4 co = u l
.16 co cr p x v.5|.14 cr co p x v1 *|.14 co cr p x v2|.30 dg = u d v3
.22 ah av R f|.08 fo ar P F *|.32 fo ar P A
.20 ha = u d|.12 ve = o l *|.12 ha = u d|.14 ve = o l|.25 ha = d d
.20 cd = o l|.25 so cd P l *|.35 cd so o l
.22 ds = o l|.20 fl = R l *|.55 cb = R l t
.20 hg = d d|.18 pr = n y *|.40 pi = o a
.24 so = P k|.22 fl cr d k *|.40 cb = u l
.24 te = n d|.12 te hm p l * ~|.30 co = u d
.30 ve = P a|.35 cl = r l *|.50 ha = R l t
.24 cr = o y|.18 co = r d v.5 *|.45 dg = u i v1.5|.3 hv = u d v2
.24 ha cl R f|.16 la cl H f *|.32 so ar P f
.18 la re G l|.14 co la H l|.14 la co G l *|.35 av ar p f
.20 co = d d|.12 cu = d d|.10 pa = r l *|.70 pa = d l
.24 pi = o k|.25 hv = u k *|.35 co = u d v.5|.3 hv = d d v1
.20 ep = r j|.10 so = P k *|.40 ds = o k
.18 ds = P a|.12 ha = u v s1 f.5 *|.18 co = u g s1.4 f1|.25 so = P k
.20 cl hm u l|.12 ve cl p l *|.12 cl ve u l|.12 ve cl p l|.14 cl ve u l|.35 ha = R l t
.35 ba = P q|.40 cl hm u q *|.50 ha co u l
.24 ae = r l|.18 so = P l *|.45 ba = n i s.3
.28 cr = o k|.22 co = u l *|.60 cb = r l t
.22 cu tr g l|.14 fl = n l *|.35 ci = o l t
.28 ar = P F|.22 lo = p f|.14 ha = u f *|.45 pa = p f
.26 co dc h F|.10 la eb G f *|.18 co ar H f v1|.40 re so p k
.35 ve = P k|.35 cl = o l t|.14 ha = R l *|.55 hv = R l t
.25 fl = o a|.30 cb = r l s.2 *|.70 ha = u l s.5
.14 pr av g l|.10 av pr h l *|.09 pr av g l|.09 av pr h l|.09 pr av g l|.2 av = p l
.26 be cu n l|.24 cu be o l *|.55 hg = R i t
.22 be so n q|.26 cl so u q *|.35 ha hm r d
.24 ha hm u d|.24 ha = R i s.4 *|.40 eb = P f
.16 mo = R d|.12 ve re P l *|.40 ve = o a t
.22 tr ds h l|.14 pa ds g F * ~|.30 ae = d d
.18 ep = u l|.14 dg = u l *|.14 co = d l|.14 ba = d l|.35 fl = p l
.30 so cr P k|.25 cl cr r k *|.45 cb ds r l
.24 dc hm R J|.10 fo hm G F *|.45 co hm h l v1
.16 ci = o i|.16 co = d x v1 *|.16 ci = o i v2|.35 co = u l v3
.30 ha dg R l|.30 hv = R l t|.12 eb = P k *|.40 eb = P k
.35 lo = P a|.45 fl = o l t *|.60 ha = u l t
.22 cr = o d|.14 dg = R i s.6 *|.60 co = R v s.9
.30 be = n i|.30 cl = u i s.3|.12 pa = p f *|.35 av = p f
.18 su hm n d|.20 co hm d d|.10 ds hm h f *|.45 re = n d
.14 cb la h x v.5|.14 la cb g x v1|.14 cb la h x v2 *|.35 dg ar i A v3
.24 pi = P k|.18 hg = p k *|.45 dg = u k
.13 cu = k y|.12 cu = l y|.12 cu = k y|.10 dg = u s s.5 *|.35 cu = p y
.24 cl re u d|.30 cl su u d *|.45 be hm n d
.30 ve = P l|.45 fl = P l t *|.60 dc = R l t
.18 co la i d|.18 la co j d *|.20 co dg i F|.35 dg co j f
.12 ds = o a|.10 ha ds u v s.6 *|.14 ds ha u v s.8|.30 dg = u s s.6|.2 re = d y
.24 cl hm u l|.14 so hm p l * ~|.55 so hm n l
.30 pi = n i|.30 ba = u i s.3 *|.70 dg = u v s.6 v1
.16 cl so g l|.16 so cl h l|.16 co fl g l *|.16 fl co h l|.16 cl = u l|.4 hm = r l
.24 dg = u d|.12 av = d d *|.45 av hg p l t
.26 dc = R J|.12 eb = P q *|.30 cr = P q t|.35 co = u l
.26 ds pr h l|.14 pa = p f * ~|.45 cb = R l
.20 fl fl p J|.14 so = P l *|.16 fl = p j|.14 so = P l|.45 cb = u l
.24 co = n i|.24 ci = o l *|.60 co cu d l
.20 co = r l|.24 cr = o l *|.60 cb = R l t
.20 cr co p x v1|.18 co cr r x v2 *|.45 hv = R l v4
.26 ae = u i s.4|.24 hv = R v s.8 *|.45 dg = p l
.35 pi = o k|.30 pi = u k *|.70 co = u k
.24 ci = o d|.18 su re n i *|.45 ae = n x
.26 lo = P l|.24 ci = o l|.12 pa = r l *|.45 co = d l
.30 cl cr u l|.24 ha cr R i s.5|.08 so cr P k *|.40 so ar P k
.24 lo re o a|.18 ha lo u v s.5|.18 hv = u v s1 *|.60 dg = d v s1.2
.35 hg = u d|.35 dc = R d *|.16 eb = P d|.35 be = o y
.24 lo = P y|.14 fl = R l|.14 ha = R s s.4 *|.45 ds = P a t
.24 co cr k F|.24 cr co l f *|.24 co cr k F|.35 be = P x
.14 av re h d|.14 la re g d|.14 av re h d *|.14 la re g d|.25 re hm k d
.30 so = P q|.35 cb so u q *|.45 dc dg R l t
.16 co = p x v1|.14 ci = o l v1.5|.12 co = r l v2 *|.40 av = p f v3
.24 cl la R f|.18 av ar G F *|.20 co cl H l|.35 ha hm u l t
.28 ba = o d|.35 ha = R i s.7 *|.70 ha = u v s1
.20 co = r l|.18 ba = p l *|.35 co la G a v1|.3 ba = n l v1
.24 te = o d|.20 te hg n l *|.50 dg te u l
.40 cr = P a t|.40 pi = o v s.5 t|.10 ae = R s s.9 *|.70 dg = R v s1
.25 hm so p d|.25 so = p y *|.80 fl cr r y
.28 cb = u l|.28 ha = R l t *|.14 ve = P l|.14 ha = u l|.35 ve = P l
.35 cl = u l|.40 dc = R l t|.16 eb = P a *|.45 eb = P a
.22 cu re g i|.22 re cu h i|.22 cu = n l *|.60 co = R i s.4 t
.30 dg = R i s.4|.24 co = u v s.6 *|.60 av = p v s.7
.35 la dc H l|.10 co eb G f *|.35 dg ar h l v1|.45 re hm n d v1
.30 ds = o a t|.35 cb = R l *|.80 cb = u l
.30 su = n i|.30 be = o t s.5 *|.80 co = n t s.7
.40 ve = P l t|.45 fl = P a t|.35 ha = R l *|.60 dc = R l t
.26 fo = P F|.24 lo la G f *|.45 cl = r l t
.24 fl = R l t|.18 ha fl R l *|.12 fl ha u l|.12 ha fl R l|.45 dg = R i s.5 t
.14 co so g d|.14 so co h d|.14 co so g d v.5|.14 cl = u d v1 *|.60 co = r d v2
.35 pi = o t s.3|.35 cu = u t s.6 *|.80 dg = u t s.9 v1
.22 av cl d l|.18 cl av d l|.18 co ha d l *|.18 ha co d l|.40 dg = u v s.5
.35 co = u d|.40 cr = o i t|.14 ae = n l *|.70 ba = n l
.35 cl pi u i|.35 ha pi R i s.6|.14 eb pi n v s.6 *|.60 so pi n v s.6
.26 cd = P l|.26 cd = R l *|.70 cd cb k l t
.24 cb la G f|.18 la cb H F *|.18 cb = u l|.45 ha = R l t
.35 ha = R J|.12 eb = P l * s.0|.14 ha = R j|.12 eb = P a|.45 co = o l t
.30 ar = P l|.35 lo = o l t|.14 dg = R l *|.60 dg = p f
.24 cu tr n d|.24 tr cu n d v.5|.12 cb = R l *|.50 fl = r d v1
.26 ha so R l|.22 so ha R l *|.12 eb = P l|.40 co = o l
.40 av hm d d|.80 av hm n d *|.35 av hm u d
.35 dc la H l|.16 la co G f v1 *|.16 dg la H F v2|.50 ar = P k v2
.35 so = P a t|.40 ve = o a t *|.70 hv = R l
.20 fl so p l|.14 so fl p l|.14 cb so g d|.14 so cb h d *|.60 dg = u l
.24 be = o d|.24 dc = R d *|.60 cu dg i l
.30 pr = r l t|.18 pa = r l * ~|.45 av = d l
.35 cr = n q|.35 cl cr u q *|.60 dg cr u q
.20 fl = o y|.24 mo = P y|.12 ae = R l *|.70 ae = R l t
.16 la hm g l|.16 co hm h l|.16 la hm g l *|.16 co hm h l|.16 la hm g l|.30 pr hm n d
.16 cu = p J|.16 ds = p j|.16 cu = R J|.14 ds = P j *|.55 dg = R l
.40 dg = u i s.3|.35 ve = u v s.5 t|.12 fl = P k *|.60 fl = P k
.14 cb so G l|.12 so cb H l *|.12 dc eb G F|.12 eb dc H f|.45 ci = R l t
.40 cr = P k|.45 cb = o k t *|.70 dg = R l
.35 cl = R l|.24 av cl p l *|.80 av cl n l t
.30 cb = P k|.16 so = P k t *|.60 co = R k
.45 lo = P a t|.50 fl = o v s.3 t *|.80 ha = R v s.8
.16 cu = r l|.12 fl cu g l|.12 cu fl h l *|.12 fl = o l|.60 cb hm R l
.22 be cu o l|.22 cu be o l v.5|.20 hg = R i s.4 v1 *|.80 co = R v s.8 v3
.35 co = u i s.5|.40 dg = R v s1 *|.16 av = p v s1|.70 ba = d v s1
.35 ha be R l|.30 co be u i s.4 *|.80 dg cl R t s1
.45 fl = P a t|.45 cb = o l t *|.90 ha = R l t
.40 su cr n d|.14 co cr h d *|.60 re cr n d
.35 hg = u d|.45 dg = R i s.5 *|.70 ba = P l
.50 pi = P a t|.50 pi = n t s.6 t|.10 dg = R s s1.1 *|.90 co = R v s1.4
.30 pi = u d|.40 ba = u i s.4 *|.90 hv = u v s.8 v1
.35 so = P k t|.35 ve = R k t *|.90 cb = R l t
.50 dc = R f|.10 eb = P f *|.70 eb = P k
.40 ve cl H l t|.40 cl ve G l t *|.40 ha = R l t|.50 eb = P l
.30 av tr d d|.30 tr av d d|.30 cu = n t s.5 *|.90 hv = u t s.8 v-1
.40 be = P d|.40 cr = u t s.4 *|.90 hg = u t s.8 t
.40 cl so u q|.40 dc so R q t *|.80 so = P q
.40 cl cr u l|.40 ha cr R l *|.40 av cr d f|.60 av ha p f
.30 pr re d d|.60 pr re n d|.06 av re d d *|.70 av hm r d
.50 ha = R i s.6|.60 co = P v s1 t *|.16 so = P k|.70 so = P k t
.13 hg = d d|.09 pi = d d *|.13 hg = d d|.09 pi = d d|.13 hg = r d|.09 pi = n d
.50 cl = R l|.50 hv = R l t|.40 eb = o k *|.80 ba = P k
.40 ba = u i s.3|.40 co ha u v s.7|.14 co so n v s.7 *|.80 co av n v s.8
.50 pi = P t s.2|.50 be = n t s.5|.40 co = u v s.8 *|1.0 dg = R v s1.2 v2
.50 cr = P k t|.50 ci = o l t|.12 co = R l s.3 *|1.0 dg = R v s1 t
.60 re = n d|.40 su re n d|.40 co = u i s.4 *|1.2 cr = n t s.8 v-1`.trim().split('\n');
// coups de base : ils s'enchaînent au lieu de se répéter
const BASE = `
.05 av ds g f *|.18 av ar g f
.05 ds av h F *|.18 ar av h F
.05 pa = p l *|.20 co = d l
.05 la ar G f *|.18 co ar h l
.05 ar la H F *|.18 ar co g l
.06 co av p x v.5 *|.20 av re d d v1
.05 so cl p f *|.18 fo cl g f
.05 cl so u J *|.18 av so p F`.trim().split('\n');
// déplacements : chacun a ses variantes, tirées à tour de rôle
const MVT = {
  touche: `.08 fl = r d *|.24 re = d d
.08 fl re r d *|.28 re = d d`,
  saut: `.10 lo = p y|.16 co = u g|.35 dg = d v
.10 ar = p y|.16 ha re u J|.35 co = d v
.10 fl = p y|.16 ha = R i|.40 ae = d y`,
  double: `.10 cu = o t|.32 cu = o t f1|.25 co = u v f1
.10 cr = d i v.2|.30 cr = u i v2|.25 dg = u v v2
.10 co = p g|.34 ha = R t f-1|.25 co = p y f-1
.10 av ar g K v.3|.28 co = h A v1|.25 ae = u v v1`,
  elan: `.08 ar = P f|.26 ar = P F|.12 ae = p l
.06 cu = P t|.28 cu = P t f1|.12 ae = p a f1
.07 cr co p x v.4|.22 co cr p x v1|.12 ae = d l v1
.07 fo ar G F|.24 fo ar G F s.1|.12 re ar g f`,
  chute: `.07 so ae P q|.35 so ae P q|.30 fl re o k
.07 ba = P a|.25 ba = P a|.25 lo = p l
.07 so ar G k|.30 so ar G k|.30 hm re u q`,
  repos: `.6 cl hm u d|1.2 cl hm u d|.5 su hm n d|.8 su hm n d|.4 re = d d
.5 dg = R d|.9 ha = R i|.6 hg = n d|.5 hm = d l|.9 hm = g l
.5 tr re h d|.3 av re h d|.4 tr re h f|.25 pa re p f|.5 re = d d
.6 be = n d|1.4 be = n d|.4 cl = u d|.6 co = u d
.5 hm te k d|1.1 hm te k J|.5 fl cr l d|.8 cr = d d
.6 cu = n t s.35|1.6 cu = n t s.45|1.2 pi = n t s.4|.5 ae = d d`,
  bond: `.10 lo = p y|.16 co = u g|.35 dg = d v`,
  impact: `.08 so ar G k|.50 so ar G k|.25 re = d d`,
  victoire: `.25 cr re d d|.30 ha re R d *|.9 ha re R d|.25 re = d d`,
  envol: `.13 ar = P y|.10 ba = u i|.34 ae = u v s.25|.25 dg = d d
.12 lo = P a|.12 ha = R i v.3|.36 ha = u v v1|.25 ae = d d
.12 ar re G F|.12 ha ar u J|.36 ha ar u J s.2|.25 dg = d d`,
  vol: `.12 ha = u i v.2|.30 ha = u i v1
.10 cu = o t|.34 cu = o t f1|.2 ar = p v f1`,
};
const kM = {}; for (const k in MVT) MVT[k] = MVT[k].trim().split('\n').map(x => x.trim());
export const mouvement = k => { const l = MVT[k], i = kM[k] = ((kM[k] ?? -1) + 1) % l.length, g = lire(l[i]); g.libre = k !== 'repos'; g.mvt = k; const v = VRAIS.mvt[k]; if (v) vrai(g, v[i % v.length]); return g; };
const JETER = '.12 dc = R l|.08 av = P f *|.30 so = P f';

const cache = new Map, bras = (n, g) => { const b = BRAS[n]; return g ? [b[0], -b[1], -b[2], b[3], -b[4], -b[5], b[6]] : b; };
export function lire(l) { if (cache.has(l)) return cache.get(l); let D = 're', G = 're', C = 'd', V = 'd', t = 0; const g = { f: [], T: 0, d: 0, tenir: -1 }; let tours = 0, salto = 0, haut = 0; l.split('|').forEach((s, i) => { const [du, d, b, c, j, ...o] = s.trim().split(/\s+/); if (d !== '.') D = d; G = b === '=' ? D : b === '.' ? G : b; if (c !== '.') C = c; if (j !== '.') V = j; haut = 0; let tr = 0, bl = 1.1; t += +du; for (const x of o) { if (x === '*') g.d = t; else if (x === '~') g.tenir = i; else if (x === 't') tr = 1; else if (x[0] === 'b') bl = +x.slice(1); else if (x[0] === 's') haut = +x.slice(1); else if (x[0] === 'v') tours = +x.slice(1); else if (x[0] === 'f') salto = +x.slice(1); }
  if (!BRAS[D] || !BRAS[G] || !TORSE[C] || !JAMBES[V] || !(du > 0)) throw Error('geste illisible : ' + l); g.f.push({ t, du: +du, D: bras(D), G: bras(G, 1), C: TORSE[C], J: JAMBES[V], s: haut, v: tours * Math.PI * 2, f: salto * Math.PI * 2, tr, bl, nd: D, ng: G }); }); g.T = t; cache.set(l, g); return g; }
let kB = 0;
const vrai = (g, v) => { if (!v || g.vrai) return g; g.vrai = v; g.d = v[2]; g.T = v[3]; return g; };
export const coup = l => vrai(lire(l.split('|').map(s => { const [d, ...r] = s.trim().split(/\s+/); return [Math.max(+d * 1.12, .10).toFixed(3), ...r].join(' '); }).join('|')), VRAIS.dsl[l]); // un coup d'arme écrit dans la même langue ; b : inclinaison de la lame dans la main
export const geste = i => i === 'jeter' ? vrai(lire(JETER), VRAIS.sorts[74]) : i >= 0 ? vrai(lire(TOUT[i]), VRAIS.sorts[i]) : vrai(lire(BASE[kB = (kB + 1) % BASE.length]), VRAIS.base[kB]);
// les cent pouvoirs d'après le niveau 200 : une prise de capture à chacun, et une phrase de secours par genre
const GENRES = { JET: ['dc cr R l', 'av so P f'], POINTE: ['cl re d d', 'av re p f'], POUSSE: ['cr cr p x', 'pa pa P f'], HAUT: ['co cl d f', 'ha ha u i'], ABAT: ['ha ha R i', 'so so P a'], TRANCHE: ['q3 cl R f', 'q4 ar P F'], OUVRE: ['cr cr d J', 'ae ae u v'], TOURNE: ['cu cu R t', 'ae ae u v v1'], RAMASSE: ['ae ae d d', 'cr cr p f'], LEVE: ['re re p a', 'ha ha u v'], SERPENT: ['cu av g t', 'av cu P f'] }, kL = new Map;
export const gesteLeg = P => { let g = kL.get(P.leg); if (!g) { const [n, d, s = 0, t] = P.ge, [a, b] = GENRES[n]; g = { ...lire(`${d} ${a}|.12 ${b} s${s} *|${t ? '.7' : '.4'} ${b} s${s}${t ? ' ~' : ''}|.25 re re d d`) }; vrai(g, P.prise || VRAIS.leg?.[P.leg - 1]); kL.set(P.leg, g); } return g; };
export const NB = TOUT.length, LIGNES = TOUT;

// état d'une chorégraphie en cours, posé sur le corps du mage
const N = 7 + 7 + 9 + 6 + 5, plat = f => [...f.D, ...f.G, ...f.C, ...f.J, f.s, f.v, f.f, f.tr, f.bl], SUITE = new Set([3, 4, 5, 6, 10, 11, 12, 13, 33]), fini = u => { u = Math.max(0, Math.min(1, u)); const s = u * u * (3 - 2 * u); return s + .10 * Math.sin(Math.PI * u) * u * u + (s - u) * .15; }; // SUITE : coude, poignet et lame arrivent après l'épaule, comme un fouet
export function jouer(e, g) { const a = e.ge, d = a && a.w > .3 ? a.v.slice() : null; if (d) { d[30] -= Math.round(d[30] / 6.2832) * 6.2832; d[31] = 0; } e.ge = { g, t: 0, w: d ? a.w : 0, v: d || plat(g.f[0]).map((x, i) => i > 28 && i < 33 ? 0 : x), de: d, but: g.f.map(plat), tenu: 0, deQ: a && a.w > .15 && e.q ? e.q.slice() : null }; }
export function majGeste(e, dt, canal) { const a = e.ge; if (!a) return; const { g } = a, F = g.f; if (g.vrai) { if (g.tenir >= 0 && canal && a.t >= g.d - 1e-3 && a.tenu < 8) a.tenu += dt; else a.t += dt; const t = a.t, f = F.findIndex(x => x.t >= g.d - 1e-3), b0 = F[Math.max(0, f - 1)].bl, b1 = F[Math.max(0, f)].bl; a.v[33] = t < g.d ? b0 + (b1 - b0) * Math.pow(Math.min(1, t / g.d), 2) : b1; a.v[30] = 0; { let i = 0; while (i < F.length - 1 && t >= F[i].t) i++; const A = i ? F[i - 1].s : 0, u = Math.max(0, Math.min(1, 1 - (F[i].t - t) / F[i].du)); a.v[29] = A + (F[i].s - A) * u * u * (3 - 2 * u); } if (t > g.T) { a.w -= dt * 4.2; if (a.w <= 0) e.ge = null; } else a.w = Math.min(1, a.w + dt * 13); return; } let i = 0; while (i < F.length - 1 && a.t >= F[i].t) i++;
  if (g.tenir >= 0 && canal && a.t >= F[g.tenir].t - 1e-3 && a.tenu < 8) { a.tenu += dt; i = g.tenir; } else a.t += dt;
  const f = F[i], u = Math.max(0, Math.min(1, 1 - (f.t - a.t) / f.du)), k = f.du < .15 ? 1 - Math.pow(1 - u, 1.7) : u * u * (3 - 2 * u), A = i ? a.but[i - 1] : a.de, B = a.but[i]; const vif = f.du < .15, kE = vif ? fini(u) : k, kS = vif ? fini(u * 1.18 - .18) : (z => z * z * (3 - 2 * z))(Math.max(0, u * 1.25 - .25)), kT = vif ? fini(u * 1.25) : Math.min(1, k * 1.15); for (let q = 0; q < N; q++) { const x = A ? A[q] : q > 28 && q < 33 ? 0 : B[q]; a.v[q] = x + (B[q] - x) * (q > 28 && q < 33 ? k : SUITE.has(q) ? kS : q > 19 && q < 23 ? kT : kE); }
  if (a.t > g.T) { a.w -= dt * 4.5; if (a.w <= 0) e.ge = null; } else a.w = Math.min(1, a.w + dt * 14); }

// le geste se fond dans la marche : bras et torse toujours, jambes seulement si elles sont libres
const OT = new Float32Array(300); const OSB = ['bras', 'avant', 'main'];
export function poserGeste(e, E) { const a = e.ge; e.dy = e.dyA || 0; e.tour = 0; e.poids = 0; if (!a || a.w <= 0) return; const w = a.w * a.w * (3 - 2 * a.w), id = E.id; if (a.g.vrai) { const [h, lw] = gesteVrai(e, a, w), plus = a.g.vrai[4], u = Math.min(1, a.t / (a.g.d + .14)); e.poids = w; e.blade = a.v[33]; e.dy = (e.dyA || 0) * (1 - lw) + h * lw * (1 - e.air * (a.g.mvt ? 0 : 1)) + (a.g.mvt ? 0 : a.v[29] * w); if (plus === 3) e.tour = Math.PI * 2 * (u * u * (3 - 2 * u)); return; }
  const v = a.v, o = OT, t = e.t; o.set(e.os); const m = (n, k, x) => { const i = id[n] * 3 + k; o[i] += (x - o[i]) * w; }, tr = v[32] * .05;
  for (const [c, d] of [['D', 0], ['G', 7]]) { const s = c === 'D' ? 1.3 : 0; m('bras' + c, 0, v[d] + tr * Math.sin(t * 47 + s)); m('bras' + c, 1, v[d + 1]); m('bras' + c, 2, v[d + 2] + tr * Math.sin(t * 53 + s * 2)); m('avant' + c, 0, v[d + 3] + tr * Math.sin(t * 61 + s)); m('avant' + c, 1, v[d + 4]); m('avant' + c, 2, v[d + 5]); m('main' + c, 0, v[d + 6]); }
  for (let k = 0; k < 3; k++) { m('bassin', k, v[14 + k]); m('buste', k, v[17 + k]); m('tete', k, v[20 + k]); } o[id.bassin * 3] += v[31] * w;
  const lw = a.g.libre ? w : w * (1 - Math.min(1, e.al * 1.6) * (1 - e.air)), n = (b, x) => { const i = b * 3; o[i] += (x - o[i]) * lw; }, z = (b, x) => { const i = b * 3 + 2; o[i] += (x - o[i]) * lw; }; let bas = -9;
  for (const [c, q] of [['G', 23], ['D', 26]]) { n(id['cuisse' + c], v[q]); z(id['cuisse' + c], v[q + 1]); n(id['tibia' + c], v[q + 2]); n(id['pied' + c], Math.max(-.7, Math.min(.9, -(v[q] + v[q + 2]) * .8))); const h = .44 * Math.cos(v[q]) * Math.cos(v[q + 1]); bas = Math.max(bas, h + .05, h + .42 * Math.cos(v[q] + v[q + 2]) * Math.cos(v[q + 1])); }
  for (const n of VRAIS.os) { const i = id[n] * 3; sur(e, n, o[i], o[i + 1], o[i + 2], 1); } e.poids = w; e.blade = v[33]; e.dy = (e.dyA || 0) * (1 - lw) + (bas - .86) * lw * (1 - e.air) + v[29] * w; e.tour = v[30] * w; if (a.t > a.g.T) e.tour = v[30]; if (v[31]) { const f = v[31] * w; e.dy += 0; }
}
