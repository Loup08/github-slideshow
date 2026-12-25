// Quel jeu cette page ouvre-t-elle ? L'île de Niveau Zéro, ou Haute-Tension, le jeu des Combattants. Les deux partagent tout le reste.
export const COMBAT = typeof document !== 'undefined' && document.documentElement.dataset.jeu === 'combattants';
