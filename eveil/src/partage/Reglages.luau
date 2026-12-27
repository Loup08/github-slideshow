--!strict
-- Tous les nombres d'équilibrage qui ne dépendent pas d'un pouvoir.
return {
	pv = 100,
	vitesse = 22,
	vitesseGarde = 8,

	-- Les dégâts et la vitesse des coups sont dans Armes.luau.
	fenetreCombo = 1.1,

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

	-- Blessures. Roblox demande de déclarer le sang et la violence dans le
	-- questionnaire de maturité avant de publier ; mettre sang = false l'enlève.
	sang = true,
	membres = true, -- les membres peuvent être arrachés
	chanceMembre = 0.95, -- multiplie la part de vie enlevée par le coup
	delaiEntreMembres = 5,
	delaiRepousse = 16, -- secondes au calme pour qu'un membre repousse
	hemorragieMembre = 2.2, -- PV perdus par seconde
	hemorragieMax = 4,
	coagulation = 0.14, -- ce que l'hémorragie perd chaque seconde
	dureeBandage = 2.2,
	rechargeBandage = 14,
	soinBandage = 10,

	-- Modes d'éveil
	seuilEveil = 0.5, -- part de vie en dessous de laquelle on peut s'éveiller
	rechargeEveil = 45,

	-- Énergie : une seule barre de 100, qui paie toutes les techniques (champ `cout` de Pouvoirs.luau).
	energieDepart = 60,
	energieParSeconde = 5,
	energieConcentration = 34, -- par seconde, en se concentrant
	energieParCoup = 4, -- quand un coup au corps à corps touche
	energieParDegatSubi = 0.25,
	energieParKO = 35,
	coutEveille = 0.6, -- pendant un éveil, tout coûte moins cher
	vitesseConcentration = 5,

	-- Récompenses
	eclatsJoueur = 40,
	eclatsBot = 15,
	xpJoueur = 50,
	xpBot = 20,
	soinKO = 25,

	-- Dans Roblox Studio, tous les grimoires sont ouverts pour pouvoir les essayer.
	-- Sans effet dans le jeu publié.
	toutOuvertDansStudio = true,
	toutOuvertAuCreateur = true, -- pour essayer le jeu publié, sur téléphone par exemple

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
