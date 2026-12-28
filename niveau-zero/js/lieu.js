// Le monde de cette page.
import { COMBAT } from './quel.js';
import ILE from './monde.js';
import VILLE from './monde2.js';
import { poids } from './pluie-plan.js';
if (!COMBAT) { ILE.arbres = ILE.arbres.filter(a => poids(a[1], a[3]) < .15); ILE.batis = ILE.batis.filter(b => poids(b[1], b[3]) < .3); } // le chemin de pluie a ses propres arbres
export default COMBAT ? VILLE : ILE;
