// Ce que le décor et les effets confient à la physique, sans la connaître : physique.js remplit ces cases quand elle est prête.
export const objets = { pierre: null, pan: null, oter: null, oterBati: null };
export const pierre = (...a) => objets.pierre?.(...a) || null, pan = (...a) => objets.pan?.(...a) || null, oterObjet = x => { if (x?.b) objets.oter?.(x); }, oterBati = b => objets.oterBati?.(b);
