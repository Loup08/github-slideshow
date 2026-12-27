--!strict
-- Tous les nombres d'équilibrage qui ne dépendent pas d'un pouvoir.
return {
	pv = 100,
	vitesse = 22,
	vitesseGarde = 8,

	-- Coups de poing : quatre coups qui s'enchaînent, le dernier projette.
	degatsCombo = { 5, 5, 5, 9 },
	delaiCoup = 0.36,
	delaiFinCombo = 1,
	fenetreCombo = 1,
	porteeCoup = 8.5,
	etourdiCoup = 0.5,

	-- Garde : elle encaisse ce total de dégâts avant de se briser.
	garde = 35,
	gardeParSeconde = 6,
	degatsBloques = 0.15,
	etourdiGardeBrisee = 1.6,

	-- Esquive
	rechargeEsquive = 2,
	invincibleEsquive = 0.3,
	vitesseEsquive = 95,
	dureeEsquive = 0.2,

	-- Au-delà de cette durée d'étourdissement d'affilée, la cible redevient libre.
	etourdiMax = 2.8,

	-- Jauge ultime (pleine à 100)
	ultParDegatInflige = 1.1,
	ultParDegatSubi = 0.6,
	ultParSeconde = 0.8,

	-- Récompenses
	eclatsJoueur = 40,
	eclatsBot = 15,
	xpJoueur = 50,
	xpBot = 20,
	soinKO = 25,

	-- Des bots complètent l'arène jusqu'à ce nombre de combattants (0 = aucun bot).
	combattantsMin = 4,

	-- Ville
	demiVille = 110, -- la moitié du côté de l'île
	delaiReconstruction = 60, -- secondes sans dégât avant qu'un bâtiment se reconstruise
	soutienMin = 0.62, -- part des murs d'un étage en dessous de laquelle tout s'effondre
	blocsMax = 6000, -- au-delà, les blocs ne sont plus découpés mais cassés en entier
	degatsEffondrement = 14,
	degatsVoiture = 12,
	degatsMur = 5, -- être projeté à travers un mur

	profondeurMort = -45,
	protectionApparition = 2,
	delaiRetourMenu = 5, -- secondes sans combattre avant de pouvoir quitter l'arène
}
