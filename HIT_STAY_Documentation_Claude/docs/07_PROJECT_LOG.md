# Journal de projet et décisions
Dernière consolidation documentaire : 24 décembre 2026.

## État connu (captures et échanges, pas audit GitHub)
- Choix A+B validé : repaire de pirates immersif + manga 2D stylisé, couleurs et expressions fortes.
- Première interface : illustration détaillée, rejetée car trop chargée, cartes de poker incorrectes et confusion sur le nombre de sièges.
- Deuxième interface : vue croupier et six personnages visibles, composition mieux alignée ; tenues trop proches de streetwear anime générique. Éditeur de personnage visuellement prometteur.
- Troisième planche artistique : six pirates, encrage, vêtements asymétriques, tricorne et noragi. Direction artistique retenue comme référence. La planche de « calques superposables » n'est pas une preuve que les calques sont interchangeables.
- Capture du prototype de Grok : écran avec options de peau, coiffure, tenue, cicatrices, accessoire et liste de fichiers PNG actifs. Le principe de superposition est présenté, mais sa réalité n'a pas été inspectée. Rendu géométrique rejeté par Sofiaan.
- Décision : créer les illustrations avec un générateur d'images, puis intégrer les assets dans le moteur. Deux bustes maîtres homme/femme. Animation statique acceptée ; trois animations simples maximum.
- Prompt de reprise transmis pour Claude. Dépôt, branche, stack, droits d'accès, moteur réel et état réseau non vérifiés.
- Aucun code ni asset installé dans le dépôt par Dot. Ce pack est uniquement documentaire.

## Décisions verrouillées
| ID | Décision | Statut |
|---|---|---|
| D01 | Maximum six joueurs ; vue croupier, tous les avatars visibles | Validée |
| D02 | Manga 2D stylisé, pirate japonais, cyberpunk discret | Validée |
| D03 | V3 artistique comme référence ; rejet du dessin géométrique | Validée |
| D04 | Personnalisation réelle et deux bases homme/femme | Validée |
| D05 | Maximum trois animations simples, facultatives | Validée |
| D06 | Ne pas refaire le projet de zéro ; préserver l'existant | Directive de reprise |
| D07 | Jetons purement fictifs et non convertibles | Contrainte |
| D08 | HIT, STAY + KAIKAIJIN | Nom de travail, à confirmer |

## Prochaine mission
Audit du dépôt, collecte des références et validation des vrais assets maîtres. Puis prototype d'avatar modulaire à deux bases sur des couches réelles. En parallèle seulement si possible sans réécriture, tests du moteur existant selon 06_ACCEPTANCE_TESTS.md.
Ne pas étendre le catalogue ni ajouter de rig avancé avant le test de compatibilité.

## Questions ouvertes
- Nom final, stack, branche et commandes réelles.
- Les assets maîtres ont-ils été générés et approuvés ?
- Moteur réseau et gestion de déconnexion existants ?
- Dimensions, ancrages et masques de couleur confirmés sur les vrais visuels ?
- Règles numériques de timeout/reconnexion à préciser.

## Modèle à ajouter à chaque session (ne pas écraser les anciennes décisions)
### YYYY-MM-DD — Mission
- Objectif :
- État initial / commit :
- Fichiers modifiés :
- Décisions (validées par qui, raisons) :
- Tests effectués / résultats :
- Défauts connus ou tests non exécutés :
- Commit final :
- Prochaine action concrète :

### 2026-12-24 — Fiabilisation du moteur, salons en ligne, direction artistique et personnalisation
- Objectif : demande de Sofiaan, « règle tout » : défauts de l'audit, mises libres, triche, création de la DA, module de personnalisation.
- État initial / commit : prototype de Grok, `main` à `6619e70`.
- Fichiers modifiés : `src/hitstay/` (règles), `src/server/` et `src/app/api/` (salons), `src/lib/db.ts`, `src/avatar/` (options, ordre des calques), `src/ui/` et `src/app/globals.css` (écrans), `public/assets/avatar/v1/`, `public/assets/table/`, `tools/avatar-art/` (illustrations sources et découpe), `README.md`, dépendances.
- Décisions :
  - Validée par Sofiaan : montant de mise libre (tout entier jusqu'au plafond), création de la DA.
  - Conventions techniques, **à valider** : 60 s par tour ; absent après 20 s de silence, puis 4 s avant que le serveur joue ; 25 s au plus à l'abattage ; le serveur ne mise jamais de jeton à la place d'un joueur.
  - Illustrations dessinées avec un générateur local et gratuit (Qwen-Image-Edit dans ComfyUI) à partir des maîtres V3, puis découpées en calques 1024 px. Le jeu n'appelle jamais de générateur.
  - Retirés car remplacés par l'éditeur (toujours dans l'historique Git) : `Avatar.tsx`, `ModularPirateBust.tsx`, `PrototypeLab.tsx`. Conservés mais inutilisés : `public/assets/pirate-poc/` et son script.
- Tests effectués / résultats :
  - `npm test` : 57/57. `npm run typecheck`, `npm run lint`, `npm run build` : sans erreur.
  - Parties complètes en ligne à 2, 4 et 6 clients sur la version de production : jetons conservés, aucune carte secrète reçue par un autre client, 415 tentatives de triche toutes refusées.
  - Navigateur, ordinateur (1366 px) et téléphone (375 px) : accueil, éditeur, table à 2, 4 et 6, mise de 10 tapée au clavier, HIT/STAY, abattage, fin de partie, rechargement en pleine partie en ligne, départ, trois manches en passant l'appareil.
  - Planches de contrôle des avatars : coiffures × tenues × couvre-chefs sur les deux bustes.
- Défauts connus ou tests non exécutés :
  - Vrai PostgreSQL non testé (base locale PGlite seulement). Pas de test avec de vrais joueurs sur plusieurs appareils.
  - Pas de limite au nombre de salons créés par une même adresse : à ajouter avant une mise en ligne publique.
  - `npm audit` : 1 alerte haute et 1 modérée dans PostCSS livré avec Next 15 (corrigées par Next 16) ; les alertes critiques restantes sont dans vitest (outil de test).
  - Un joueur seul après la fin d'une partie en ligne doit quitter la salle et en ouvrir une autre.
- Commit final : `8bd345e` sur la branche locale `feat/moteur-fiable-et-avatars` (non poussée).
- Prochaine action concrète : Sofiaan joue une partie, valide la DA et les délais, puis décide de la publication sur GitHub.

- Complément du 2026-12-24 : ajout de `Jouer.cmd` (double-clic : démarre le jeu et ouvre le navigateur), testé à froid et serveur déjà lancé. Commit `e27f1c3`.

### 2026-12-28 — Audit complet, siège du joueur et lisibilité à six
- Objectif : prendre en compte le contexte transmis par Sofiaan (vision, règles, DA, « le personnage du joueur local » visible à table), auditer, puis corriger les écarts sans refonte.
- État initial / commit : `7a57bea` sur `feat/moteur-fiable-et-avatars`, 9 commits non poussés. GitHub (`main`) est toujours à `6619e70` : Grok ne voit pas ce travail.

**État réel**

| Sujet | État | Détail |
|---|---|---|
| Règles, mises, égalités, jetons indivisibles | Terminé | Conformes aux règles de référence, tests R01 à R08 et parties complètes de 2 à 6 |
| Solo, passage d'appareil, salons en ligne | Terminé en local | Jamais essayé avec de vrais joueurs sur plusieurs appareils ni avec un vrai PostgreSQL |
| Siège du joueur local à table | Corrigé ce jour | Il manquait depuis la première version (D01) |
| Lisibilité à l'abattage | Corrigé ce jour | Mains coupées sur téléphone, totaux adverses absents |
| Personnalisation | Incomplet | Peau, cheveux, barbe, tenues, marques, accessoires présents. Un seul visage par base : pas de choix de visage, d'yeux ni de morphologie |
| Expressions neutre / positive / négative | Envisagé | Une seule expression par personnage |
| Limite de création de salons | Envisagé | Nécessaire avant une mise en ligne publique |

- Fichiers modifiés : `src/hitstay/game.ts` et `types.ts` (champ `shown`), `src/ui/Table.tsx`, `src/app/globals.css`, `vitest.config.ts` ; ajout de `src/ui/Table.test.tsx`.
- Décisions :
  - Demandé par Sofiaan : le joueur local est assis à la table, avec un tag « Vous » discret.
  - Convention technique, **à valider** : les sièges sont dans le même ordre pour tout le monde (vue du croupier). Le joueur n'est donc pas toujours au centre.
  - Chaque siège n'affiche que ce que toute la table voit (`shown`, calculé par le moteur). Les cartes privées restent uniquement dans la main du bas.
  - À l'abattage, le total remplace la mise sous chaque main ouverte. Sur téléphone, la pioche, le dé et le pot s'effacent à ce moment-là.
  - Sur les petits écrans de téléphone, les montants rapides (1, 5, 10, Max) laissent la place à la table ; le curseur et la saisie restent.
- Tests effectués / résultats :
  - `npm test` : 68/68 (11 nouveaux). `npm run typecheck`, `npm run lint`, `npx next build` : sans erreur.
  - Navigateur : solo à 2, 3 et 6 (1024×768, 1366×768, 375×812, 375×640), une manche à 3 en passant l'appareil, une manche en ligne à deux clients sans carte secrète reçue par l'autre.
- Défauts connus ou tests non exécutés : 4 et 5 joueurs contrôlés par les tests mais pas à l'écran ; ceux du 2026-12-24 restent valables.
- Commit final : `e22c4e0` sur `feat/moteur-fiable-et-avatars`, branche poussée sur GitHub avec l'accord de Sofiaan ; `main` inchangée.

**Plan priorisé**
1. Valider cet écran, puis publier la branche pour que Grok reparte de la même base.
2. Faire valider par Sofiaan le rendu des calques et l'ordre fixe des sièges.
3. Une vraie partie à plusieurs appareils : fun, rythme, délais (60 s / 20 s / 4 s).
4. Expressions positive et négative, déjà affichables dans les gros plans.
5. Deux ou trois visages par base, à partir des maîtres V3.
6. Avant une mise en ligne publique : limite de création de salons, vrai PostgreSQL.

### 2026-12-28 — Personnages redessinés, table vivante, aide à la lecture et niveaux solo
- Objectif : retour de Sofiaan après avoir joué. Calques des personnages ratés (visage et corps de la femme, dreads sous la tenue de pirate), rendu fade et plat, gagnant pas assez clair, parties trop faciles, manque d'aide pour un débutant.
- État initial / commit : `16367ed` sur `feat/moteur-fiable-et-avatars`.

**Fait**

| Sujet | Détail |
|---|---|
| Personnages | Nouveaux bustes homme et femme, 4 visages × jeune / vieilli par base, 3 tenues, 3 coiffures, tricorne et bandana redessinés et redécoupés |
| Table | Cartes distribuées depuis la pioche et retournées, carte qui se soulève sous le doigt, dé lancé, jetons qui vont au pot puis au gagnant, lanternes et mer animées, lumière sur le joueur actif |
| Lecture | Jauge total / limite, étapes de la manche, conseil à chaque tour, explication de la victoire |
| Solo | Mousse, Matelot, Capitaine : mêmes règles, et ils ne voient jamais les cartes privées |

- Fichiers modifiés : `src/hitstay/ai.ts`, `src/avatar/`, `src/ui/` (dont `Seat`, `Centre`, `Dock`, `Gauge`, `Ambience`, `motion`, `explain`), `src/i18n/hitstay.ts`, `src/audio/table.ts`, `src/app/globals.css`, `src/app/effects.css`, `src/app/layout.tsx`, `src/server/rooms.test.ts`, `public/assets/avatar/v2/`, `tools/avatar-art/` (`busts.py`, `register.py`, `pictures/v2/`, `jobs.json`). Les calques v1 et les maîtres V3 sont intacts.
- Décisions :
  - Validés par Sofiaan : les quatre chantiers ci-dessus et les places fixes identiques pour tous. Demandés par Sofiaan, rendu validé le 2026-12-28 : silhouettes, quatre visages jeunes ou vieillis.
  - Conventions techniques, **à valider** : visages nommés « Visage 1 à 4 » ; sur un écran d'ordinateur de moins de 820 px de haut, les montants rapides disparaissent au profit de la table (curseur et saisie restent).
  - Le bouton « Effets » et le réglage système « réduire les animations » arrêtent tous les mouvements.
- Tests effectués / résultats :
  - `npm test` : 89/89. `npx tsc --noEmit` et `npx eslint src` : sans erreur. `npx next build` : sans erreur.
  - Difficulté mesurée sur 40 parties à 4, joueur prudent simulé (25 % = égalité) : gagne 67,5 % contre Mousse, 30 % contre Matelot, 22,5 % contre Capitaine. Petit échantillon : ordre de grandeur seulement.
  - Navigateur : solo à 6 (1366×768 en français, 375×640 en anglais), solo à 4 (375×812), une manche à 3 en passant l'appareil et une manche en ligne à deux clients (1024×768), éditeur (1366×768).
  - Planches de contrôle : tenues, coiffures, couvre-chefs, visages et accessoires, sur une sélection de combinaisons, pas toutes.
- Défauts connus ou tests non exécutés :
  - Difficulté mesurée contre un joueur simulé, pas encore ressentie par Sofiaan.
  - Couper les effets pendant que des jetons volent les laisse finir leur trajet (moins de 2 s).
  - Tables à 5 et animations sur un vrai téléphone non contrôlées à l'œil. Les réserves du 2026-12-24 (vrai PostgreSQL, plusieurs appareils, limite de création de salons) restent valables.
- Commit final : aucun, travail local non enregistré en attente de l'accord de Sofiaan.
- Suite : Sofiaan a refusé la scène en 3D proposée ce jour-là, voir l'entrée suivante.

### 2026-12-28 — Mise en scène de la table, en 2D
- Objectif : pousser la beauté et l'animation du jeu.
- État initial / commit : `16367ed` plus le travail local de l'entrée précédente, non enregistré.

**Fait**

| Sujet | Détail |
|---|---|
| Décor | Cabine découpée en plans ; mer, nuages et lune dessinés en direct derrière les vitres ; lanternes qui se balancent ; léger décalage des plans avec la souris |
| Météo | La houle et la pluie montent avec le pot ; un éclair et un coup de tonnerre quand un capitaine fait tapis |
| Capitaines | Lumière chaude du côté de la lanterne la plus proche, froide de l'autre ; cheveux qui bougent. Dessins inchangés |
| Dé | Même solide que l'illustration : 8 triangles pour les 8 limites de 5 à 12. Il roule et s'arrête sur la limite tirée par le moteur |
| Jetons et cartes | Pot en vraies piles dont la valeur est exacte ; jetons en cloche avec leur ombre ; cartes données face cachée puis retournées |
| Mise en scène | La vue se penche vers le joueur actif puis s'approche du gagnant ; lignes de vitesse manga ; gros plans recadrés sur le visage |

- Fichiers : nouveaux `src/ui/` `Sea`, `seaShader`, `mood`, `useStaging`, `Die`, `dieShape`, `ChipPile` et leurs tests ; modifiés `Ambience`, `Centre`, `Seat`, `Table`, `Dock`, `motion`, `HitStayApp`, `PirateAvatar`, `audio/table.ts`, `globals.css`, `effects.css` ; `tools/table-art/cabin.py` et ses images `cabin.webp`, `lantern-1` à `4.webp`. `decor.webp`, `table.webp` et `die.webp` intacts.
- Décisions :
  - Validé par Sofiaan : rester en 2D, enrichir la table actuelle, n'installer aucun moteur 3D. Aucun paquet ajouté.
  - Conventions techniques, **à valider** : météo liée au pot, tonnerre au tapis, zoom sur le gagnant.
  - La scène n'utilise que l'état public. Les totaux de jetons et l'étiquette du gagnant attendent la fin de l'abattage, et la jauge attend que le dé s'arrête : ils annonçaient le résultat trop tôt.
  - Pot partagé : ni gros plan ni zoom, pour ne pas désigner un seul gagnant.
  - **À valider** : la consigne limite chaque avatar à 3 animations simples ; il y a aujourd'hui la respiration, les cheveux, la joie et la défaite.
  - Sans WebGL2, ou tant que les images découpées ne sont pas arrivées, l'illustration d'origine s'affiche. Si l'appareil est trop lent, la mer animée s'arrête d'elle-même après quelques secondes et l'illustration revient. « Effets » et « réduire les animations » arrêtent tout.
- Tests effectués / résultats :
  - `npm test` : 101/101 (12 nouveaux). `npx tsc --noEmit`, `npx eslint src`, `npx next build` : sans erreur.
  - Une manche jouée par un robot sous Chrome : 1366×768, 1024×768, 1280×1024, 1920×1080, 375×812, 375×640, de 2 à 6 capitaines. Rien ne sort du cadre, aucune erreur en console.
  - Version de production : son activé, effets coupés, mouvement réduit (0 animation en cours) et réseau lent (jamais de décor vide).
  - Une manche en ligne à deux clients, sans carte secrète reçue par l'autre, puis passage à la manche 2. Une manche à 3 en passant l'appareil.
  - Fluidité sur ce PC (RTX 3080, écran 165 Hz) : 165 images/s ; processeur bridé six fois : au moins 80.
- Défauts connus ou tests non exécutés :
  - Sans aucune accélération graphique, en 1920×1080 : environ 20 images/s. Le bouton « Effets » est là pour ça.
  - Pas essayé sur un vrai téléphone, ni sous Safari ou Firefox.
  - Couper les effets pendant que des jetons volent les laisse finir leur trajet (moins de 2 s).
- Commit final : aucun, travail local en attente de l'accord de Sofiaan.
- Prochaine action concrète : Sofiaan joue une partie et dit ce qui est trop, ou pas assez.

### 2026-12-28 — Mises fermées expliquées à l'écran, dossier de présentation
- Objectif : Sofiaan ne pouvait parfois pas miser après la révélation, ou n'avait pas de second tour de mises. Il demande aussi des captures et un texte à montrer à ChatGPT.
- État initial / commit : `16367ed` plus le travail local des deux entrées précédentes, non enregistré.
- Observé : ce n'est pas un défaut du moteur mais la règle du plafond commun (`02_RULES.md`, étapes 6 et 8), appliquée sans rien dire. Un capitaine à zéro après l'ante supprime les deux tours de mises ; une mise au plafond supprime le second. Entre robots : 2 à 8 % des manches ; plus souvent dès qu'un joueur mise le maximum.
- Fait : un message nomme qui ferme les mises, l'étape sautée est barrée, la règle est ajoutée à la page « Règles ». **Aucune règle modifiée.**
- Fichiers : `src/ui/explain.ts` et son test, `Dock.tsx`, `src/i18n/hitstay.ts`, `globals.css` ; `presentation/texte.md` et trois captures.
- Tests : `npm test` 104/104 (3 nouveaux) ; types, lint et build sans erreur ; manches jouées par un robot en 1920×1080, 1366×768 et 375×640, en ligne à deux et en passant l'appareil.
- **À trancher par Sofiaan** : garder la règle de l'émission ou ajouter des pots secondaires ; passer ou non en 2,5D (il rouvre la question, la décision « rester en 2D » tient jusque-là).
- Commit final : aucun.
- Prochaine action concrète : retours de ChatGPT, puis choix de Sofiaan.

### 2026-12-28 — Pots secondaires : un tapis n'arrête plus les mises des autres
- Objectif : un joueur sans jetons ne doit plus empêcher les autres de miser.
- État initial / commit : `16367ed` plus le travail local des entrées précédentes, non enregistré.
- **Décision validée par Sofiaan** (« les autres, ils continuent à jouer. C'est le jeu ») : écart assumé avec l'émission. Remplace le plafond commun et le message « mises fermées » de l'entrée précédente.
- Fichiers : `showdown.ts` (découpe en pots), `game.ts`, `ai.ts` (les robots comptent ce qu'ils peuvent gagner), `types.ts` ; `explain.ts`, `BetPanel.tsx`, `Centre.tsx`, `src/i18n/hitstay.ts` ; `02_RULES.md`, `06_ACCEPTANCE_TESTS.md`, `README.md`, `presentation/texte.md`.
- À l'écran : bouton « Tapis N », « Pots 76 + 12 », résultat « Mori +12 · Akane +14 » avec la raison.
- Tests : tests des nouvelles règles écrits d'abord, en échec, puis `npm test` 126/126, dont 80 parties au hasard de 2 à 6 joueurs sans jeton perdu ; types, lint et build sans erreur. Manches avec tapis inégal jouées par un robot à 4 sur un même appareil (1920×1080, 1366×768, 375×740) ; une manche en ligne à deux, sans tapis inégal.
- Non testé : un pot secondaire en ligne avec plusieurs appareils ; vrai téléphone, Safari, Firefox.
- Commit final : aucun.
- Prochaine action concrète : retours de ChatGPT, puis choix 2D ou 2,5D par Sofiaan.

### 2026-12-30 — « La cabine prend vie » : relief 2,5D sans moteur 3D
- Objectif : appliquer la direction reçue de ChatGPT (`KUROSHIO_Direction_Claude.md`), transmise par Sofiaan sans commentaire. Interprété comme « à réaliser », dans son propre premier palier : du relief sans moteur 3D. Aucun paquet ajouté.
- État initial / commit : `16367ed` plus le travail local des entrées précédentes, non enregistré.
- Fait :

| Sujet | Changement |
|---|---|
| Premier plan | La table continue jusqu'au bas de l'écran ; main, total, réserve et boutons sont posés dessus, regroupés, et ne bougent jamais avec la caméra ; phase dans une plaque ; même étiquette « VOUS » sur le siège et la main |
| Relief | Bord éclairé et ombre du bois, épaisseur et ombre des cartes, mises couchées sur le tapis, ambre sur les côtés et froid en haut ; plaques d'encre étroites, encoche pour le tour, dernier geste sur étiquette papier |
| Boutons | « Miser » et « Parole » de même taille ; « Se coucher » à part ; « Dépassement de N » |
| Relance | Caméra vers le joueur puis retour, éclat d'encre derrière lui, vague d'encre vers le pot, trois jetons. Le fond bouge moins que la table |
| Gros plans | Sur ordinateur, panneau réduit dans le coin, à la place du bandeau qui cachait les visages et les cartes. Sur téléphone, retiré : il cachait un total quand quelqu'un avait pioché ; la plaque dorée et le verdict nomment le gagnant |
| Abattage | Mains, totaux, puis la raison soulignée (« 4 cartes contre 3 »), puis le paiement 0,65 s plus tard |
| Téléphone | Paysage : table à gauche, décision à droite, défilement si l'écran est trop bas. Plus de débordement à 320 px. Réserves des capitaines en 14 px. Une longue jauge n'écrase plus la main |

- Fichiers : `src/ui/` `motion`, `useStaging`, `explain`, `Table`, `Seat`, `Dock`, `Gauge`, `HitCard`, `CloseUp` et tests (`motion.test.ts` nouveau) ; `globals.css`, `effects.css`, `i18n/hitstay.ts` ; `tools/table-art/board.py` et `board.webp`, `burst.svg`, `wave.svg`. `table.webp`, `decor.webp`, `die.webp` et les personnages sont intacts.
- Décisions :
  - Écarté : « garder les mises fermées », écrit avant la décision de Sofiaan. Les pots secondaires restent.
  - `KuroshioRelance.ts` n'est pas importé : il aurait ajouté une seconde caméra. Son rythme est repris.
  - Écart au brief : l'abattage dure plus que 950–1350 ms. À six, le dernier total n'apparaît qu'à 1,1 s ; la raison arrive à 1,45 s et le paiement part à 2,1 s.
  - **À valider par Sofiaan** : le rendu d'ensemble, l'éclat d'encre, la taille du panneau.
- Tests (Chrome, ce PC : RTX 3080, écran 165 Hz) :
  - `npm test` 134/134 (8 nouveaux) ; types, lint et build sans erreur.
  - Même donne avant et après : `presentation/avant-apres-pc.jpg` et `avant-apres-telephone.jpg`.
  - 1920×1080, 1366×768, 1024×768, 844×390, 390×844, 375×740, 360×740 et 320×640, de 2 à 6 capitaines selon la taille : aucune erreur, rien de coupé, commandes immobiles (1 px d'écart en 844×390, 3 px en 320×640). Le panneau ne couvre ni carte, ni pot, ni visage dans les manches rejouées.
  - Cartes piochées par les adversaires, de 2 à 6 capitaines, sur ces mêmes tailles : ni le pot, ni le dé, ni la plaque ne les couvrent. Sur les écrans de 320 px de large, quand un capitaine a beaucoup pioché, le dé ou le pot peut encore toucher une carte de quelques pixels.
  - Téléphones plus bas (800×360, 667×325, 568×320, 375×667, 320×568) : tous les boutons atteignables, au besoin en faisant défiler.
  - Contraste au moment de miser, en 1920×1080, 844×390 et 375×740 : tous les textes au-dessus du seuil (4,5, ou 3 pour les grands).
  - Relance : environ 0,7 s du premier au dernier élément. Fluidité mesurée entre les gestes : 165 images/s ; une image longue de 0,1 à 0,2 s au départ du paiement.
  - Effets coupés en plein vol : table au repos aussitôt. Manche suivante demandée avant le paiement : rien ne traverse la nouvelle manche.
  - En ligne à deux sans carte secrète reçue, en passant l'appareil, et avec tapis inégal.
  - Relecture du code par un second agent : boutons hors d'atteinte sur petit téléphone couché, paiement qui survivait à la fin de partie, relance attribuée au suiveur quand deux actions arrivent ensemble en ligne. Les trois sont corrigés. Rejoué : fin de partie avec « Manche suivante » avant le paiement ; en ligne, un joueur prêt tout de suite ne coupe pas le paiement chez l'autre.
- Non mesuré / non testé : vrai téléphone, Safari, Firefox, onglet masqué en pleine relance.
- Sous l'objectif du brief : « Historique » fait 26 px de haut en paysage et « EN » 38 px de large (objectif 44) ; sur téléphone, les prénoms, « Limite » et « Pot » restent en 11 px, et l'étiquette « VOUS » en 9 à 11 px, faute de place à six en ligne.
- Non fait : portraits du téléphone en deux arcs de trois (change les places validées) ; nouvelles illustrations (mains, dos, postures) ; vraie 3D.
- Commit final : aucun.
- Prochaine action concrète : Sofiaan joue une manche et tranche les points « à valider ».

### 2026-12-30 — Une seule scène de mise : caméra verrouillée, premier plan, relief des bustes
- Objectif : brief de Sofiaan en quatre points, sur la seule scène de mise à six, même donne. Pas de moteur 3D, pas de changement de règle.
- État initial / commit : `16367ed` plus le travail local des entrées précédentes, non enregistré.
- Fait :

| Sujet | Changement |
|---|---|
| Caméra | Zoom, secousse et décalage à la souris supprimés. Portrait du coin, éclat derrière le personnage et lignes derrière le gagnant supprimés, y compris pour l'hésitation, la victoire et l'élimination |
| Geste | « Relance +N » sur papier devant le siège, puis jetons vers le pot, puis compteur, puis plaque rouge du tour suivant. Le pot garde ses jetons jusqu'à l'arrivée des nouveaux (avant : il disparaissait une demi-seconde). Les robots attendent 1,5 s après un paiement (0,9 s sinon). Le montant reste affiché effets coupés |
| Premier plan | Main agrandie, total à côté des cartes, grain du feutre jusqu'en bas, tranche des cartes, ombre qui s'élargit quand la carte se lève |
| Bustes | Liseré chaud côté lanterne, froid sur l'épaule opposée, ombre derrière le bois ; dessins intacts ; bustes descendus derrière la table |
| Téléphone | Moins de vide au centre : bustes et prénoms agrandis, cartes cachées glissées sous la carte visible, longues mains sur trois ou quatre colonnes. Le montant du pot passe à côté du dé ; avec plusieurs pots, leur détail remplace le petit tas de jetons |

- Fichiers : `src/ui/` `motion`, `useStaging`, `useLocalGame`, `Table`, `Seat`, `Centre`, `ChipPile`, `BetPanel`, `Ambience`, `HitStayApp` ; `CloseUp.tsx` supprimé ; `PirateAvatar.tsx`, `globals.css`, `effects.css`, `i18n/hitstay.ts` ; `tools/table-art/board.py`, `felt.webp` et `cloth.webp` nouveaux, `burst.svg` supprimé. `src/hitstay` : seul le délai d'un test change.
- Ordre des tours : la règle va de gauche à droite. Dans la partie filmée, le centre (Mori) agit donc une première fois avant la droite (Renji), puis une seconde fois après. Rien n'est mis en scène : c'est une vraie partie solo, dont seul le hasard est fixé.
- Tests (Chrome, ce PC) :
  - `npm test` 137/137 (3 nouveaux) ; types, lint et build sans erreur.
  - Positions relevées toutes les 50 ms : bustes, pièce, dé et boutons immobiles de la mise à la victoire en 1920×1080 et 375×740 ; pendant toute la vidéo aussi.
  - Bas des bustes derrière le bois en 1920×1080, 1366×768, 1024×768, 430×932, 390×844, 375×740, 360×740, 320×640 et 844×390 (au plus juste, à ras). Avant : jusqu'à 14 px de vide.
  - Téléphone, manches jouées : six en 320 px, une en 360 et une en 375, jusqu'à 10 cartes devant un capitaine, aucun contact avec le paquet, le dé ou le pot.
  - Pire cas forcé dans la page (10 cartes et une relance de 29 pour Akane, Suzu ou Renji, pot simple puis trois pots) en 320×640, 320×568, 375×740, 390×844, 430×932 et 844×390 : aucun contact, rien ne sort de l'écran. Au plus juste : à ras en 320×568 avec trois pots, avant le dernier réglage qui a encore écarté ce cas. Quatre pots et plus : non vus à l'écran.
  - En ligne à deux sans carte secrète reçue ; en passant l'appareil, le capitaine suivant lit bien « +N ».
  - Contraste au moment de miser en 1366×768 : tous les textes au-dessus du seuil.
  - Relecture par un second agent : vignettes de l'éditeur décadrées, survol des cartes sans effet pendant le choix, montant perdu en passant l'appareil. Corrigés et rejoués.
- Livrables : `presentation/scene-de-mise/` (avant/après effets coupés, carte levée, vidéo de 10,9 s à vitesse réelle, défauts restants annotés).
- Défauts restants, montrés dans `defauts-restants.jpg` : cartes publiques face au joueur et à cheval sur le bois ; côtés de table vus presque du dessus, encre crénelée ; paquet et dé vus de face, chiffre qui déborde sur les arêtes.
- Observé, antérieur à cette passe : après un démarrage à froid, la première salle en ligne peut répondre « Le port ne répond pas » le temps que la base locale s'ouvre ; le second essai passe.
- Non testé : vrai téléphone, Safari, Firefox.
- **À valider par Sofiaan** : la scène, puis le sort des trois défauts restants.
- Commit final : aucun.
- Prochaine action concrète : Sofiaan regarde la vidéo et choisit, objet par objet, entre retouche 2D et vraie 3D.

### 2026-12-30 — Le capitaine qui agit s'avance, rendu refait d'après l'image de Sofiaan

- Demande : le rendu doit ressembler à l'image de référence (`presentation/personnages-en-action/reference.jpg`) ; à chaque action, le joueur ressort avec la profondeur vue sur Suzu ; une image par personnage à la fin.
- Interprétation : la caméra reste verrouillée, seul le capitaine qui agit grandit et se penche. Remplace « même échelle pour tous ».

| Sujet | Fait |
|---|---|
| Capitaines | Un dessin penché par personnage, tiré du buste validé, coupé en corps (derrière la rambarde) et bras (devant). Cicatrice de Genzo reprise du dessin validé |
| Décor | Cabine, tempête, rambarde, tapis, cartes, jetons, dé, paquet et encre repeints d'après la référence. Mer, pluie et éclair animés ; l'éclair répond à la relance |
| Lecture | Annonce à l'encre rouge près du capitaine, jetons qui vont de sa main à la pile, bouton principal au pinceau |
| Téléphone | Même geste, à l'échelle de l'écran ; annonce sur la plaque |

- Fichiers principaux : `src/app/scene.css`, `src/app/effects.css`, `src/avatar/crew.ts`, `src/ui/{Seat,Table,Dock,Die,Sea,ChipPile}.tsx`, `src/ui/{motion,seaShader,useLocalGame}.ts`, `public/assets/{table,avatar/pose}/`, `tools/avatar-art/poses.py`, `tools/table-art/scene.py`. Aucune règle du jeu modifiée.
- Observé :
  - `npx tsc --noEmit` et `npx eslint src` : aucune erreur. `npx vitest run` : 143 tests réussis. `next build` : réussi.
  - Six parties réelles en 1920×1080, une relance par capitaine, aucune erreur dans la page. Tirages choisis pour que chacun relance ; aucun état forcé.
  - Pire cas forcé (10 cartes et une relance de 29) en 320×640, 320×568 et 844×390 : aucun contact. En 390×844 : aucun contact, mesuré avant les derniers réglages.
  - Contraste au moment de miser en 1920×1080 : tous les textes visibles au-dessus du seuil.
  - En passant l'appareil : le capitaine suivant voit la relance et qui l'a faite.
  - En ligne : création de salle vue ; partie complète à deux non rejouée après cette passe.
  - Relecture par un second agent : aucune fuite de carte cachée. Défauts corrigés ensuite.
  - Effets coupés pendant la distribution puis pendant une relance : table au repos aussitôt. Panne graphique provoquée, effets coupés : le décor peint reprend la place de la mer.
- Corrigé, non rejoué à l'écran : tapis pour suivre annoncé sans « + » (test automatique seulement), boutons d'au moins 44 px, nouvelle distribution après une partie finie à la première manche.
- Limite, levée par l'entrée suivante : seules les six apparences d'origine ont un dessin penché. Un personnage modifié s'avance avec son buste, sans le bras. C'est le cas des autres capitaines quand on se passe l'appareil (apparence tirée au hasard) et, en ligne, de tout joueur qui a changé son personnage.
- Écarts restants avec la référence : éclair plus discret et lune en partie cachée par la fenêtre ; mains plus grandes, qui cachent en partie le voisin (Genzo derrière Mori, Suzu derrière Renji, Renji derrière Suzu) ; réserves et mises affichées en plus.
- Non testé : vrai téléphone, Safari, Firefox.
- **À valider par Sofiaan** : le rendu, à partir des six images.
- Commit final : aucun.
- Prochaine action concrète : Sofiaan regarde les six images et dit lesquelles reprendre.

### 2026-12-30 — Chacun crée son personnage, et tous se penchent

- Demande de Sofiaan : pas de personnages au hasard, « il y a de la personnalisation, donc les gens, ils choisissent ce qu'ils veulent ». L'animation du capitaine qui s'avance est approuvée dans le même message.
- État initial : `16367ed` et les passes précédentes, non commitées.

| Sujet | Fait |
|---|---|
| Passer l'appareil | Chaque joueur ouvre l'éditeur, crée et nomme son personnage. L'appareil s'en souvient. Plus aucun tirage au hasard par le jeu |
| Se pencher | Douze nouveaux dessins (homme ou femme, trois tenues, bras à droite ou à gauche) habillés avec la peau, le tissu, le visage, les cheveux, la barbe, les marques et les accessoires choisis |
| Équipage | Les six capitaines gardent leur dessin à leur place d'origine ; ailleurs, le bras va toujours vers le milieu de la table |

- Fichiers : `src/avatar/{lean,crew,layers}.ts`, `src/avatar/leans.json`, `src/avatar/PirateAvatar.tsx`, `src/ui/{Seat,HitStayApp,Creator}.tsx`, `src/ui/{storage,useLocalGame}.ts`, `src/app/{scene,globals}.css`, `src/i18n/hitstay.ts`, `public/assets/avatar/pose/` (12 Mo, chaque personnage ne charge que les siens), `tools/avatar-art/{draw_leans,leans}.py`, `tools/avatar-art/leans.drawings.json`, `tools/avatar-art/pictures/lean/`. Aucune règle du jeu modifiée. Dessins faits en local, sans génération payante.
- Observé :
  - `npx tsc --noEmit` et `npx eslint src` : aucune erreur. `npx vitest run` : 150 tests réussis. `next build` : réussi.
  - Deux parties à six personnages inventés, en 1920×1080 et dans deux ordres de places, et une en 390×844 : une relance par joueur, aucune erreur dans la page.
  - Équipage par défaut à 2, 3, 4, 5 et 6 joueurs, une relance chacun : bras vers la table, titre lisible.
  - Personnages chauves et sans barbe, à cinq et à six : têtes propres dans le jeu.
  - Retour depuis l'éditeur d'un joueur : on revient à l'équipe. Nom fait d'espaces : « Capitaine 2 » s'affiche.
  - Pire cas forcé sur téléphone : aucun contact en 320×568 à la fin ; en 320×640, 390×844 et 844×390, mesuré avant les dernières retouches des dessins et de l'annonce.
  - En solo, relance d'un capitaine de l'équipage : aucune erreur. En ligne : création de salle avec un personnage modifié.
  - Relecture par un second agent : aucun défaut grave ; nom fait d'espaces affiché vide et bouton Retour de l'éditeur qui menait au menu, corrigés ensuite.
  - Vu à l'écran puis corrigé et rejoué : les cheveux longs s'effaçaient au-dessus de la manche ; ils tombent maintenant devant. Plaque noire ou seconde oreille près du visage sur quatre dessins, cachée par les cheveux et la barbe. À deux joueurs, annonce sur le titre et bras vers l'extérieur.
- Défauts restants : la grande main cache en partie le voisin ; les cheveux longs passent sur le pouce quand le bras part à gauche ; petites mèches isolées dans certaines coiffures ; toutes les combinaisons de l'éditeur n'ont pas été regardées une par une (les fichiers de chaque tenue, couleur et peau sont vérifiés par un test).
- `draw_leans.py` reprend le script qui a servi aux dessins ; il n'a pas été relancé depuis son rangement.
- Non testé : partie en ligne complète avec des personnages modifiés, vrai téléphone, Safari, Firefox.
- **À valider par Sofiaan** : les images de `presentation/personnages-personnalises/`.
- Commit final : aucun.
- Prochaine action concrète : Sofiaan crée son personnage, joue une partie et dit ce qui le gêne.

### 2026-12-30 — Menu d'accueil

- Demande de Sofiaan : kit `KUROSHIO_Kit_Claude.zip` et sa maquette, à intégrer dans le vrai jeu, en local, sans pousser ni déployer.
- État initial : commit local `c007338` (tout le travail précédent), non poussé.

| Sujet | Fait |
|---|---|
| Accueil | Le pirate du joueur, le titre, trois modes, un accès direct à la personnalisation |
| Branché sur l'existant | Solo, salles en ligne, un seul écran, éditeur, règles, langue, son, effets, profil enregistré |
| Clavier et doigt | Flèches, début, fin, Entrée ; un appui ouvre ; le focus revient au bouton d'où l'on vient |
| Langue | Dans les réglages et la barre du haut des autres écrans, le bouton dit « English » ou « Français » au lieu de « EN » ou « FR » |
| Son | Un navigateur sans `AudioContext` ne provoque plus d'erreur |

- Fichiers : `src/ui/{Home,HomeArt}.tsx`, `src/ui/Home.test.tsx`, `src/app/home.css`, `public/assets/table/brush-red.webp` (nouveaux) ; `src/ui/HitStayApp.tsx`, `src/app/{globals.css,layout.tsx}`, `src/i18n/hitstay.ts`, `src/audio/table.ts` (modifiés). Aucune règle, aucun dessin de personnage ni aucune animation de table modifiés.
- Observé, en simulation :
  - `tsc --noEmit` et `eslint src` : aucune erreur. `vitest run` : 155 tests réussis. `next build` : réussi dans une copie de travail.
  - Éditeur, solo, local, salles et table revus à trois tailles de téléphone, dans les deux langues : rien ne déborde.
  - Parcours complet dans Chrome et contrôle des dix formats ; moteur de Safari (WebKit) en 390×844 et 1440×810.
  - Regardés à l'écran : dreadlocks, tricorne, cheveux longs, barbe pleine, base féminine.
  - Relecture par un second agent : flèches bloquées quand la souris reposait sur un mode, corrigé et testé ; Entrée maintenue qui pouvait rouvrir l'écran quitté, corrigé sans test dédié.
- Images « milieu » et « local » sur téléphone : choix obtenu au clavier ; au doigt, un appui ouvre directement le mode.
- Limites : à 320 px de large, « personnaliser » est rogné sous les vignettes de l'écran local (hors du menu, non corrigé) ; les navigateurs sans fenêtres `popover` (Safari avant 17) affichent mal les réglages et perdent les flèches du menu ; sur téléphone, le haut d'une coiffure ou d'un chapeau passe sous la barre de préférences, comme dans la maquette.
- Non testé : vrai téléphone, vrai Safari, Firefox, lecteur d'écran.
- **À valider par Sofiaan** : `presentation/menu/` (images et deux vidéos), et le pirate retourné vers le menu.
- Commit final : « feat: menu d'accueil avec le pirate du joueur ». Le 2026-12-31, Sofiaan a demandé de vérifier et de pousser la branche `feat/moteur-fiable-et-avatars` (pas `main`).
- Contrôle avant l'envoi public (observé) : aucune image ni vidéo ne contient de workflow, de chemin local ou d'EXIF ; ni secret ni e-mail trouvé dans les fichiers envoyés. `tsc`, `eslint src` et 155 tests repassés sans erreur.
- Prochaine action concrète : Sofiaan valide le menu, en particulier le pirate retourné vers les modes.

### 2026-12-31 — Le pirate reste en place pendant la personnalisation

- Demande de Sofiaan : garder la position et l'angle du pirate lors de la personnalisation.
- Avant : l'éditeur redessinait le pirate plus petit, ailleurs et tourné dans l'autre sens.
- Fait : un seul pirate (`Hero`) pour le menu et l'éditeur, y compris pour les autres capitaines de « Passer le pont ». Le panneau défile seul ; sur téléphone, il occupe le bas de l'écran, avec les onglets et « Valider » toujours visibles.
- Fichiers : `src/ui/{Home,HitStayApp,Creator}.tsx`, `src/ui/Home.test.tsx`, `src/app/{home,globals}.css`.
- Observé, en simulation : place, taille et angle identiques à l'aller, pendant et au retour sur onze formats dans Chrome, et sur deux formats dans le moteur de Safari (WebKit). Clavier : aucun choix caché sous les barres. Parcours du menu : 30 contrôles réussis. `tsc`, `eslint src`, 155 tests et `next build` : réussis. Relecture par un second agent : un défaut de défilement au clavier, corrigé et testé.
- Limites : la vignette « À la table » et la table gardent le sens d'origine, donc le cache-œil y est de l'autre côté. En 568×320, il reste peu de hauteur pour les choix.
- Non testé : vrai téléphone, vrai Safari, Firefox, lecteur d'écran.
- Commit final : « feat: visages en perspective, éditeur et animations refaits », poussé sur `feat/moteur-fiable-et-avatars` à la demande de Sofiaan (pas `main`).
- Prochaine action concrète : Sofiaan essaie la personnalisation.

### 2026-12-31 — Visages, éditeur et animations

- Demande de Sofiaan : animations et effets plus fluides et cohérents, visages dans la bonne perspective, personnalisation plus belle.
- Cause des visages faux : les traits d'un dessin étaient collés dans le contour d'une autre tête. Le crâne, l'oreille et la mâchoire n'avaient pas la même perspective que les yeux et la bouche.

| Sujet | Fait |
|---|---|
| Visages | Les 16 (4 visages, 2 âges, 2 bases) sont des têtes entières, chacune découpée dans son propre dessin. Les noms et les choix ne changent pas |
| Barbes | Le bouc et la barbe pleine sont redessinés sur chacun des 4 visages masculins, dans les 5 couleurs ; la patte finit en pointe devant l'oreille |
| Tricorne | Plus de bandeau de peau claire sous le bord. La femme porte le même chapeau que l'homme, sans mèches coupées |
| Capitaines penchés | Les 12 dessins reçoivent la vraie tête du personnage ; aucune tête n'y est plus peinte. L'homme en chemise a retrouvé sa nuque, prolongée par le code (peau dans l'ombre et contour) |
| Éditeur | Même langage que le menu : bleu nuit, laiton, coup de pinceau rouge, portraits à la lanterne, pastilles rondes. Une nouvelle tenue apparaît d'un coup, une fois tous ses dessins chargés |
| Se pencher | Le buste et le dessin penché se relaient quand leurs yeux coïncident ; ce point est calculé pour chaque place et chaque écran, sans réglage à la main |
| Mouvements | Deux courbes communes à tout le jeu. Le personnage respire sans se déformer. Sur téléphone, un capitaine qui dit « Parole » ne sort plus du cadre |

- Fichiers : `tools/avatar-art/{busts,leans}.py`, `jobs.json`, `README.md` ; `src/avatar/{layers.ts,PirateAvatar.tsx,avatar.test.ts}` ; `src/ui/{Home,Creator,HitStayApp,Seat}.tsx` ; `src/app/{home,globals,scene,effects}.css` ; `public/assets/avatar/{v2,pose}`. Les 10 anciennes barbes sont supprimées. Aucune règle modifiée, aucune référence écrasée.
- Dessins faits en local avec ComfyUI, sans service payant.
- Observé, en simulation dans Chrome :
  - `tsc`, `eslint src`, 155 tests et `next build` : réussis. Parcours du menu : aucun échec.
  - Une manche jouée jusqu'au résultat en 1440×810 et en 390×844, sans erreur ni fichier manquant.
  - Relais mesuré à 2, 4 et 6 joueurs, à toutes les places, sur cinq formats : l'écart entre les yeux des deux dessins est inférieur à 2,5 % de la largeur du buste (5 % en 320×568, où un capitaine peut ne faire que 10 px). Avant ce calcul, il allait jusqu'à 22 % sur téléphone. Quatre capitaines regardés image par image, en 1440×810 et 390×844 : pas de seconde tête.
  - Éditeur regardé sur cinq formats, de 320 à 1440 px.
  - Relecture par un second agent : une seconde tête possible au moment du résultat, l'ancienne tenue qui pouvait réapparaître, le pirate par défaut visible au chargement. Corrigés, sans test dédié.
- Limites : en 320×568, les capitaines disparaissent presque derrière leurs plaques (déjà le cas avant, non corrigé). Sur téléphone, un chapeau ou une coiffure haute peut passer sous la barre du haut quand un capitaine du milieu s'avance. Pendant le retour, les deux dessins se fondent environ 50 ms. Les images de `presentation/personnages-personnalises/` et les images 0 à 4 de `presentation/menu/` montrent encore les anciens visages. Les visages jeune et âgé partagent la même barbe. La fluidité en images par seconde n'a pas été mesurée.
- Non testé : vrai téléphone, Safari et Firefox pour ces changements, partie en ligne.
- **À valider par Sofiaan** : `presentation/personnages/` (visages et éditeur, avant et après), et le tricorne de l'homme repris pour la femme.
- Commit final : « feat: visages en perspective, éditeur et animations refaits », poussé sur `feat/moteur-fiable-et-avatars` à la demande de Sofiaan (pas `main`).
- Prochaine action concrète : Sofiaan valide les visages et le tricorne dans le jeu.

## 31 décembre 2026 — Essai de la table en 3D (branche `essai/table-3d`)

- **Demandé par Sofiaan** : passer à la 3D. Remplace sa consigne précédente « Reste en 2D ». Il a accepté l'installation de three.js, React Three Fiber et drei, et un essai sur une branche séparée. Le choix entre les deux voies ci-dessous reste à faire.
- **Proposition, à jeter ou à reprendre** : une page à part, `/essai-3d`. Elle ne joue pas de partie et ne touche ni au moteur, ni aux règles, ni à l'écran de jeu.
- Contenu : cabine, tempête, lanternes qui se balancent, table, cartes, dé, jetons, plaques. Cinq capitaines dessinés, et Genzo une seconde fois en volume à côté de son dessin. Boutons : miser, lancer le dé, abattre les cartes. Glisser pour tourner.
- Genzo en volume : tiré de son dessin en local (ComfyUI, modèle Pixal3D), gratuit. Le modèle Trellis 2, essayé aussi, abîmait les couleurs.
- Observé, en simulation dans Chrome, en 1440×810 et 390×844 : `tsc`, `eslint` sur les fichiers de l'essai, 155 tests et `next build` réussis ; aucune erreur dans la console ; environ 128 images par seconde sur une RTX 3080 ; 4,6 Mo à charger, dont 2,4 Mo pour le seul Genzo.
- Corrigé pendant l'essai : la scène devenait noire un instant au premier « Miser », puis au premier « Abattre les cartes ». Mesuré image par image, processeur ralenti six fois : elle reste allumée sur les trois boutons.
- Limites sur téléphone à six : les cartes des deux capitaines du milieu se chevauchent, Kaito et Suzu sont coupés au bord, les plaques sont minuscules. La mise en page du téléphone n'est pas résolue.
- Limite du dé : le résultat est sur la face du dessus (8), mais la grande face tournée vers le joueur montre un autre chiffre (9). À corriger avant tout usage en jeu.
- Comparaison inégale : quand il mise, le Genzo dessiné ne fait que grandir un peu ; les dessins penchés du jeu actuel feraient mieux.
- Limites : un capitaine dessiné reste une image plate tournée vers la caméra. Genzo en volume a des traits moins nets que son dessin, pas de mains et pas de gestes des bras. La personnalisation en volume (cheveux, tenues, accessoires) n'est pas commencée. Les poses penchées du jeu ne sont pas branchées.
- Non testé : vrai téléphone, ordinateur sans carte graphique, Safari et Firefox.
- Images de cette première version : remplacées par celles de la deuxième, ci-dessous.

## 31 décembre 2026 — Essai de la table en 3D, deuxième version (même branche)

- **Demandé par Sofiaan** : un test complet, dans le meilleur rendu possible, en cel-shading (« délire selshading »). Le style montré ici est une **proposition** : il ne l'a pas encore validé.
- Toujours une page à part, `/essai-3d`, qui ne joue pas de partie. Moteur, règles et écran de jeu : non touchés.
- Rendu : deux tons à coupe franche, hachures dans les ombres, contours à l'encre, bois et drap repeints en aplats, bleu nuit, deux lanternes et une bougie. La pluie tombe, la mer bouge ; un éclair passe toutes les 11 secondes environ. Prévu dans le code, non testé : pas d'éclair si le système demande moins d'animations.
- Pirates dessinés : les portraits et les poses penchées du jeu, sans retouche. Le bras passe par-dessus la table et jette une ombre ; le pirate se rassoit après 2,3 secondes. La plaque du voisin que le bras recouvre s'efface pendant le geste. Les six gestes ont été regardés un par un sur PC.
- Pirates en 3D : les six, faits en local et gratuitement (Pixal3D dans ComfyUI) à partir des dessins. Le dessin d'origine est reposé sur le volume partout où il le montrait ; le reste est recolorié d'après lui. Un bouton passe de l'un à l'autre.
- Dé : il se pose dans une coupelle, le résultat tourné vers le joueur ; un autre chiffre reste visible, à l'envers et dans l'ombre, sur la face du dessous.
- Téléphone : table allongée, trois pirates par côté, têtes entières et cartes visibles pour les six, dessinés ou en 3D (l'épaule de Kaito touche le bord en 3D).
- Place à table : Suzu et Mori sont échangés par rapport à l'ordre de l'équipage, parce que la main de Suzu part vers la droite et sortait de l'écran.
- Observé dans Chrome, version compilée : `tsc`, `eslint`, 155 tests et `next build` réussis ; aucune erreur dans la console ; aucune image noire en cliquant sur chaque bouton. Sur une RTX 3080, cadence non limitée : plus de 200 images par seconde. En format téléphone simulé avec le processeur ralenti quatre fois, mais cette même carte graphique : 36 à 97 selon la mesure.
- Chargement : 3,7 Mo, puis 7,2 Mo de plus au premier passage en 3D. Première image entre 3,3 et 5,5 secondes sur ce PC, 8 à 15 secondes en téléphone simulé (un jeu tournait en même temps sur le PC) ; un message d'attente s'affiche. Au premier passage en 3D, l'image se fige entre un quart et une demi-seconde.
- Limites des pirates en 3D : pas de mains ni de geste de mise, traits moins propres dans les cheveux et au cou, un seul côté du visage bien dessiné. La personnalisation (cheveux, tenues, accessoires) n'existe pas en 3D : chaque combinaison demanderait son propre modèle.
- Non testé : vrai téléphone, ordinateur sans carte graphique, Safari et Firefox.
- Images et film : `presentation/essai-3d/`. Poussé sur `essai/table-3d` à la demande de Sofiaan.
- Prochaine action concrète : Sofiaan choisit entre ses pirates dessinés et les pirates en 3D, puis on branche la scène sur le vrai jeu.

## 31 décembre 2026 — La table 3D branchée sur le vrai jeu (même branche)

- **Demandé par Sofiaan** : « Pousse et passe à la suite de l'amélioration ». L'essai a été poussé (`5828322`), puis la scène a été branchée sur le jeu. Les pirates gardés sont les **dessinés** : c'est déduit de sa réponse à cette proposition, il ne l'a pas validé mot pour mot. Le style cel-shading reste aussi à valider en jeu.
- État initial : `5828322`. Règles, moteur et serveur : non touchés. Aucune référence écrasée, aucun téléchargement en plus.

| Sujet | Fait |
|---|---|
| Table | La cabine, la mer, la table, les cartes, le dé, les jetons et les capitaines sont dessinés en 3D sous l'écran de jeu. Les mots, les chiffres et les boutons restent ceux d'avant |
| Capitaines | Les portraits et les poses penchées du jeu, avec la personnalisation du joueur. Caméra fixe. Chaque bras tend vers le centre : Suzu, à six, prend une pose habillée à son image, car son dessin sortait de l'écran à droite |
| Modes | Seul, en passant l'appareil et en ligne |
| Secours | Sans WebGL, si la carte graphique lâche ou si l'appareil est trop lent (moins de 15 images par seconde), la table peinte reprend. Le passage de l'une à l'autre se fait entre deux manches, sauf panne |
| Finesse | Si l'appareil peine, l'image devient un peu moins fine, seulement tant que cela aide |
| Attente | La scène se prépare dès le menu. « S'asseoir » attend 6 secondes au plus, puis la partie commence sur la table peinte |
| Effets coupés | La scène est immobile et n'est redessinée que quand quelque chose change |

- Fichiers : `src/table3d/` (nouveau, dont une partie vient de l'essai), `src/essai3d/`, `src/app/{deep.css,layout.tsx}`, `src/ui/{HitStayApp,Table,Seat,Centre,Die,OnlineRoom,Ambience,Sea}.tsx`, `src/ui/{motion,mood,useLocalGame}.ts`, `src/avatar/lean.ts`, `src/i18n/hitstay.ts`, `README.md`.
- Relecture par un second agent : neuf défauts. Les principaux : scène figée sur le mauvais joueur avec les effets coupés, première manche peinte quand on passe l'appareil, joueur entraîné dans une partie après « Retour », ancienne table visible après avoir quitté une salle. Huit sont corrigés. Le neuvième, la mémoire graphique, l'est pour les dessins et les formes ; les matières des capitaines sont gardées exprès, sinon l'image se figerait au capitaine suivant.
- Trouvé ensuite en jouant : à 3 ou 5 joueurs, la mise du capitaine du milieu s'écrivait sur le dé. Corrigé, avec un test.
- Seuls le tri des dessins en mémoire, la place de la mise et le sens des bras ont un test automatique. Les autres corrections ont été vérifiées dans Chrome avec des scripts qui ne sont pas dans le dépôt.
- Commandes : `tsc --noEmit`, `eslint src`, `vitest run` (261 tests sur 261) et `next build` : réussis.
- Observé dans Chrome, version compilée :
  - Parties jouées sans erreur, sur la version finale sauf mention : à 3 et 5 sur PC, à 3 sur petit téléphone simulé (375×667). Juste avant la dernière correction (place de la mise) : à 6 sur PC, à 4 et 6 en format téléphone, dont une avec trois tapis et un pot partagé.
  - Un arrêt de la page (« Target crashed ») vu une fois sur petit téléphone simulé, dans un test coupé à 28 secondes. Quatre parties rejouées ensuite dans le même format : aucun arrêt. La coupure du test est l'explication probable, pas prouvée.
  - En ligne, deux navigateurs (PC et format téléphone) jusqu'à l'abattage. Les 48 messages reçus ont tous été contrôlés : avant l'abattage, aucun ne contient une carte cachée de l'adversaire. Un test vérifie aussi que la scène ne reçoit aucune carte cachée, pas même celles du joueur local.
  - Attente après « S'asseoir », mesurée avant les corrections de la relecture : environ 0,5 s sur PC ; 1,3 s en format téléphone, processeur ralenti quatre fois.
  - Cadence, mesurée au même moment sur une RTX 3080, un autre jeu ouvert en même temps : environ 160 images par seconde sur PC ; environ 30 en format téléphone, processeur ralenti quatre fois, mais avec cette même carte graphique.
- Limites :
  - Au chargement du menu, la page se fige 0,3 à 1 seconde quand la mer animée ouvre WebGL. C'était déjà le cas : même durée sur la version du port 3000 (cinq mesures en tout). Sur un PC très chargé, cette ouverture a pris une fois 23 secondes. La table 3D ajoute, pendant que le menu est affiché, deux ou trois à-coups de 0,2 à 0,4 seconde.
  - Une main très longue (une dizaine de cartes ou plus) est serrée en bas de l'écran sur téléphone : déjà le cas avant.
  - Sur téléphone, le total du capitaine du milieu peut frôler le dé. Au début d'une manche, le chiffre du pot reste environ une seconde sur l'ancien montant.
- Non testé : vrai téléphone, Safari, Firefox, ordinateur sans carte graphique (WebGL seulement coupé dans Chrome), pots secondaires vus en 3D.
- Images et films : `presentation/table-3d/`.
- **À valider par Sofiaan** : le style 3D en jeu ; les pirates dessinés plutôt qu'en volume ; à six joueurs, la pose de mise de Suzu, qui n'est plus son dessin d'origine en 3D (la table peinte le garde).
- Commit : « feat: table 3D dans le vrai jeu, pirates de gauche tournés vers la table », sur `essai/table-3d`, demandé par Sofiaan (« Oui »). `main` non touchée.
- Prochaine action concrète : Sofiaan joue une partie, puis valide ou corrige le style 3D en jeu.

## 31 décembre 2026 — Pirates de gauche retournés et table plus proche de la référence (même branche)

- **Demandé par Sofiaan** : « Faudrait que les personnages à gauche soit dans le sens inverse ! Et faut passer à la suite graphiques ». Le premier point est fait comme demandé. Le contenu du second est **une proposition**, choisie en comparant le jeu à son image de référence (`presentation/personnages-en-action/reference.jpg`).
- État initial : le travail de la section précédente, pas encore commité. Règles, moteur et serveur : non touchés. Aucun nouvel asset, aucun téléchargement.

| Sujet | Fait |
|---|---|
| Sens des pirates | Un capitaine assis à gauche est retourné en entier : au repos, penché, sur la table 3D, sur la table peinte et dans la vignette « À la table » de l'éditeur. La place du milieu (3 ou 5 joueurs) garde le sens du dessin |
| Dessins penchés | Un seul sens de dessin, retourné à gauche. Mori et Renji gardent le leur ; Kaito, Akane, Genzo et Suzu prennent le dessin commun habillé à leur image |
| Tapis | Bleu nuit, vagues au pinceau, filet or mince |
| Bois et laiton | Bois brun foncé poli par endroits, laiton terni |
| Lumière | Mer et coins de l'image assombris, halo des lanternes sans disque visible, trait chaud dans le dos des pirates (éteint quand ils sont couchés) |
| Jetons lancés | Deux traits d'encre derrière chaque jeton |

- Fichiers : `src/avatar/{lean,crew}.ts`, `src/table3d/{Captains,Game,Props,Cabin}.tsx`, `src/table3d/{layout,shapes,stage,textures}.ts`, `src/ui/{Seat,Creator,HitStayApp}.tsx`, `src/app/{scene,home,deep}.css`, tests `lean`, `layout` et `shapes`, docs 03, 04 et 07.
- Relecture par un second agent : aucun défaut grave. Corrigés : trait de lumière resté orange sur un capitaine couché, trait plus épais quand le pirate se penche, reflet du bois qui pouvait être coupé au raccord, deux tests manquants. Gardé : la traînée d'un jeton est recalculée à chaque changement de la table ; c'est peu de points et rien ne s'accumule en mémoire.
- Commandes : `tsc --noEmit`, `eslint src`, `vitest run` (268 tests sur 268) et `next build` : réussis.
- Observé dans Chrome, version compilée finale, sans erreur : parties à 6 sur PC et à 4 en format téléphone ; en ligne, deux navigateurs jusqu'à l'abattage, 48 messages contrôlés, aucune carte cachée de l'adversaire avant l'abattage ; effets coupés, l'image se redessine à chaque changement de joueur ; place du milieu à 3 et 5, en 3D et sur la table peinte ; petit téléphone simulé (375×667) à 3 ; table peinte à 6, sur PC et en format téléphone ; page d'essai ; vignette de l'éditeur pour les places 1, 3, 4 et 6 en se passant l'appareil ; pirate personnalisé à cache-œil assis à gauche.
- Cadence, mesurée juste avant les corrections de la relecture, à 6, sur une RTX 3080 : 127 images par seconde sur PC ; 63 en format téléphone, processeur ralenti quatre fois, mais avec cette même carte graphique. La méthode de mesure n'est pas celle de la section précédente : l'effet de ce travail sur la fluidité n'est pas mesuré.
- Limites :
  - En format téléphone, les étiquettes de nom couvrent encore le bas des visages, et les boutons gardent l'ancien style. C'était déjà le cas avant.
  - Quand un capitaine se penche, sa main cache un moment son voisin.
  - Ouvert depuis le menu, l'éditeur montre toujours le pirate comme s'il était assis à gauche. En ligne, le joueur peut être assis à droite : il n'est alors pas retourné à la table.
  - Les dessins penchés d'origine de Kaito, Akane, Genzo et Suzu, et les dessins communs bras à droite, ne servent plus au jeu. Ils restent dans le dépôt (64 fichiers, 5,5 Mo).
- Non testé : vrai téléphone, Safari, Firefox.
- Images et films refaits : `presentation/table-3d/`.
- **À valider par Sofiaan** : le nouveau tapis, le bois et la lumière ; la pose commune de Kaito, Akane, Genzo et Suzu ; le style 3D en jeu.
- Commit : « feat: table 3D dans le vrai jeu, pirates de gauche tournés vers la table », sur `essai/table-3d`, demandé par Sofiaan (« Oui »). `main` non touchée.
- Prochaine action proposée : le format téléphone (visages dégagés, boutons au pinceau comme sur PC).

## 1er janvier 2027 — Format téléphone (même branche)

- **Demandé par Sofiaan** : « Oui, passe au format téléphone », en réponse à la proposition « dégager les visages cachés par les étiquettes de nom et refaire les boutons au pinceau, comme sur PC ». La disposition précise est **une proposition**.
- État initial : commit `4b4a708`, déjà poussé. Règles, moteur et serveur : non touchés. Aucun nouvel asset dans le jeu, aucun téléchargement.

| Sujet | Fait |
|---|---|
| Visages | Étiquettes plus petites, posées sous les visages ; table plus profonde, vue d'un peu plus haut |
| Boutons | Action principale au pinceau rouge, les autres bleu nuit à filet laiton, comme sur PC. Hit et Stay ont la même taille |
| Bas de l'écran | Main du joueur, total et jetons tout en bas, sous le pouce ; la consigne et les boutons juste au-dessus |
| Haut de l'écran | Phase et manche en titre ; journal et réglages à droite |
| Annonces | L'encre tombe sous la table, plus sur les visages |
| Téléphone couché | Même table que debout, à gauche ; main et boutons à droite. En ligne, temps restant et « Quitter la salle » passent au-dessus des fenêtres |
| Cartes | Une carte lisible n'est plus recouverte quand des cartes cachées sont posées entre elle et la précédente (défaut trouvé en relecture, sur tous les écrans, avec un test) |

- Fichiers : nouveau `src/app/phone.css` ; `src/app/{globals,scene,deep}.css`, `src/app/layout.tsx`, `src/table3d/{layout,useTable3d}.ts`, `src/table3d/{Game,World}.tsx`, test `layout`, docs 03 et 07.
- Relecture par un second agent : aucun secret exposé. Quatre défauts sérieux, corrigés : en-têtes des menus sans style sur téléphone, carte lisible recouverte, table qui changeait de forme selon la barre du navigateur téléphone couché, taille de Hit/Stay écrasée. Corrigés aussi : zone de toucher trop petite pour « Quitter la salle », texte de 10,5 px, tests trop faibles.
- Commandes : `tsc --noEmit`, `eslint src`, `vitest run` (562 tests sur 562) et `next build` : réussis. La toute dernière retouche (place du mot « Pot » sur les écrans courts) est du CSS seul : recompilée et rejouée, tests non relancés.
- Observé dans Chrome :
  - PC inchangé : ancien et nouveau style comparés élément par élément, du choix de la carte au résultat, 1440×810, même tirage : 0 différence sur 1 409 éléments.
  - Menus téléphone (accueil, solo, local, en ligne, salle, éditeur, règles) comparés de la même façon en 390×844, 320×568 et 844×390 : identiques, sauf le menu des réglages des écrans en ligne (marges des lignes et icône changées de 2 à 4 px).
  - Version compilée finale, à 6, sans erreur, rien ne dépasse de l'écran : 390×844, 375×553 (petit iPhone avec les barres du navigateur), 844×390. Écart entre « Limite » et le pot mesuré sur cinq formats, jusqu'à un pot de 180 : au moins 8 px.
  - Compilations juste avant, qui ne diffèrent que par quelques lignes de style : 320×568 à 5 et 6, 360×640 à 6, 667×375 à 5, 390×844 en table peinte, menu des réglages et historique ; en ligne, PC et téléphone jusqu'à l'abattage : 49 messages contrôlés, aucune carte secrète.
  - Plus tôt dans ce travail : 360×640, 768×1024, 320×568 en ligne, 2 et 4 joueurs, anglais, nom long, réglages, journal, fin de partie, et trois parties de 44 secondes à mémoire stable.
- Cadence, format téléphone à 6, processeur ralenti quatre fois, un autre jeu ouvert en même temps, ancienne et nouvelle version en alternance, deux mesures chacune : 24 et 26 images par seconde avant, 24 et 24 maintenant. Les images les plus lentes prennent environ 7 ms de plus (62 et 61 ms avant, 70 et 68 maintenant). C'est loin d'être fluide dans ces conditions, avant comme maintenant. La mesure varie beaucoup avec la charge du PC : 36 et 40 images par seconde un peu plus tard, sur la même version.
- Deux arrêts de page (« Target crashed ») vus pendant les tests. Le premier a été reproduit exprès en coupant le script de test ; le second est arrivé sur une mesure limitée à 26 secondes, alors qu'elle en dure 24 à 27. Relancée deux fois sans coupure : aucun arrêt. La cause est donc très probablement la coupure du test, pas le jeu.
- Limites :
  - Téléphone debout, table 3D : « Suit », « Hit » et « +5 » ne restent plus au-dessus du nom. L'encre les annonce, et les jetons et cartes posés les montrent. « Stay », « Couché », « Tapis » et le gain restent affichés. Sur PC, « Stay » ne reste pas affiché : c'était déjà le cas, non touché.
  - Un nom long est coupé (« Maximil… »).
  - Quand un capitaine se penchait, sa main cachait un moment les cartes voisines : réglé plus bas, la main est retirée.
- Non testé : vrai téléphone, Safari, Firefox.
- Images et film : `presentation/table-3d/` (`0-film-telephone`, `3-avant-maintenant-telephone`, `7-telephone-couche`, `8-telephone-une-manche`).
- **À valider par Sofiaan** : la disposition téléphone, debout et couché ; les étiquettes gardées ou non au-dessus des noms ; et toujours le style 3D en jeu.
- Commit : « feat: format téléphone de la table », sur `essai/table-3d`, demandé par Sofiaan (« Oui tu peux »). `main` non touchée.
- Prochaine action concrète : Sofiaan essaie sur son vrai téléphone, puis valide ou corrige la disposition.

## 1er janvier 2027 — Main des capitaines retirée (même branche)

- **Décision de Sofiaan** : « On va retirer la main des perso quand c'est leur tour c'est pas beau ». Elle remplace le bras tendu de l'image de référence du 30 décembre 2026.
- État initial : commit `4b4a708` et le format téléphone ci-dessus, pas encore committé. Règles, moteur et serveur : non touchés. Aucun nouvel asset dans le jeu, aucun téléchargement.

| Sujet | Fait |
|---|---|
| Capitaine qui agit | Plus de bras ni de main, en 3D comme sur la table peinte. Son portrait s'avance et grandit : de 18 % en 3D, de 34 % sur la table peinte en PC, de 10 % sur la table peinte du téléphone ; les autres restent dans l'ombre |
| Personnage créé | Exactement le même dessin au repos et quand il joue |
| Jetons | Ils partent de devant le capitaine, plus de sa main |
| Annonces | Sur la table peinte, l'encre se pose à côté de celui qui parle, sans couvrir un visage. En 3D, elle est un peu plus haute et plus loin des cheveux |
| Chargement | Le jeu ne charge plus aucun des 124 dessins penchés (11 Mo) |

- Fichiers : supprimés `src/avatar/{lean.ts,lean.test.ts,leans.json}` ; simplifiés `src/avatar/{crew,layers}.ts`, `src/avatar/PirateAvatar.tsx`, `src/table3d/{Captains,Game,Props,World}.tsx`, `src/table3d/{layout,link,textures,useTable3d}.ts`, `src/ui/{HitStayApp,Seat}.tsx`, `src/ui/{motion,useStaging}.ts`, `src/essai3d/`, `src/app/{scene,deep,effects}.css` ; test `layout` ; docs 03, 04, 06 et 07 ; `tools/avatar-art/README.md`.
- Laissés sur le disque, plus utilisés par le jeu : `public/assets/avatar/pose/` et les outils de dessin de `tools/avatar-art/`. Les supprimer reste un choix de Sofiaan.
- Commandes, sur la version finale : `tsc --noEmit`, `eslint src`, `vitest run` (540 tests sur 540 ; les tests du dessin penché sont partis avec lui) et `next build` : réussis.
- Observé dans Chrome, parties à 6, sans erreur et sans aucune demande de dessin penché :
  - Version finale : table 3D en 1600×900 (une manche entière, jusqu'au gagnant qui s'avance), 390×844 et 844×390 ; table peinte en 1600×900 et 1100×560 ; table 3D en 1600×900 avec les animations réduites du système.
  - Compilation juste avant, qui ne diffère que par la hauteur d'une annonce de la table peinte, une transition inutile et un commentaire : table 3D en 320×568, table peinte en 390×844, page `/essai-3d`, film du téléphone.
  - Même compilation juste avant, en ligne, PC et téléphone, deux personnages créés, jusqu'à l'abattage : 48 messages contrôlés, aucune carte secrète.
  - Même compilation, cadence, téléphone à 6, processeur ralenti quatre fois : 40 images par seconde, une seule mesure, à lire avec les réserves de la section précédente.
- Relecture par un second agent : aucun défaut grave ni moyen, cinq détails mineurs, tous corrigés.
- Limites :
  - Table peinte de secours seulement : un capitaine qui gagne ne s'avance pas, c'était déjà le cas.
  - Fenêtre PC de moins de 600 px de haut : le bas de la main du joueur est coupé. Hauteur minimale de la page déjà présente, non touchée.
- Non testé : vrai téléphone, Safari, Firefox.
- Images et films refaits : `presentation/table-3d/` (les deux films et les images `2` à `8`) ; nouvelle `9-avant-maintenant-main-telephone`. L'image `1` compare les couleurs de la table, sans main : non refaite.
- **À valider par Sofiaan** : la façon dont le capitaine qui agit s'avance.
- Commit : « feat: retirer la main des capitaines », sur `essai/table-3d`, demandé par Sofiaan (« Oui tu peux »). `main` non touchée.
- Prochaine action concrète : Sofiaan joue une partie, sur PC puis sur son vrai téléphone, et valide ou corrige ; décision à prendre sur les dessins penchés inutilisés.

## 1er janvier 2027 — Version de test en ligne (même branche)

- **Demandé par Sofiaan** : « On peut upload sur un site vercel ou pas ? », puis « Moi je veux que je puisse y jouer avec mes amis ». Accord donné pour une base Neon gratuite.
- Adresse donnée à Sofiaan, pas écrite ici parce que le dépôt est public : toute personne qui a le lien peut jouer. C'est **une version de test**, pas une publication ; le nom n'est toujours pas validé.
- Code en ligne : commit `231cdc2`, sans changement du jeu, plus deux fichiers de réglage : `vercel.json` (serveur à Francfort, moteurs de recherche priés de ne pas afficher le site) et `.vercelignore` (documents, outils et dessins penchés non envoyés).
- Projet Vercel séparé des autres, mis en ligne depuis le PC et non relié à GitHub : un envoi sur GitHub ne change donc pas le site. Base Neon neuve, offre gratuite, Francfort, liée à ce seul projet.
- Remettre en ligne une nouvelle version : `vercel deploy --prod` depuis le dossier de la branche.
- Observé :
  - Compilation sur Vercel réussie, table des salles créée (`migrate: applied 001_rooms.sql`).
  - Page ouverte sans connexion, consigne « ne pas afficher » présente.
  - À deux, PC et téléphone simulés dans Chrome, jusqu'au résultat : 48 messages contrôlés, aucune carte secrète, aucune erreur.
  - À quatre, trois joueurs pilotés par le réseau et un téléphone simulé, trois manches complètes : 161 messages contrôlés, aucune carte secrète, aucune erreur. Réponse en 46 ms le plus souvent, 202 ms au pire, depuis le PC de Sofiaan.
  - À six, cinq joueurs pilotés par le réseau et un téléphone simulé, deux manches complètes : 227 messages contrôlés, aucune carte secrète, aucune erreur. Le capitaine qui agit s'avance, regardé à quatre places.
  - Journal du serveur relu : quatre lignes, toutes le même avertissement de la bibliothèque Postgres sur le nom du mode de chiffrement ; la connexion est bien chiffrée et vérifiée. Aucune erreur du jeu.
- Limites :
  - Offre gratuite de Vercel : un million de requêtes par mois, soit environ 40 heures de partie à six (calculé, non mesuré). Au-delà, le site peut être mis en pause.
  - Une salle laissée ouverte continue d'interroger le serveur, même sans jouer : quitter la salle à la fin.
  - Création de salles à encadrer avant une vraie sortie.
- Non testé : vrais téléphones, Safari, Firefox, connexions mobiles lentes.
- Commit de `vercel.json` et `.vercelignore` : pas encore fait, en attente de l'accord de Sofiaan. Cette section est commitée avec le rendu décrit juste après.
- Prochaine action concrète : Sofiaan joue avec ses amis et dit ce qui gêne.

## 1er janvier 2027 — Lumière et matières de la table 3D (même branche)

- **Demandé par Sofiaan** : « À l'aide de tout ce que tu as installer ! Améliore le jeu graphiquement stp ». Cible retenue : son image de référence.
- État initial : commit `231cdc2`. Règles, serveur, réseau, disposition de la table et dessins des pirates : non touchés.

| Sujet | Fait |
|---|---|
| Lanternes | Redessinées (papier qui éclaire, montures de laiton, encre noire). Sur PC, sorties de dessous le titre et les boutons ; sur téléphone, visibles pour la première fois. Toujours derrière les têtes |
| Lumière | Chaude et par aplats près des lanternes, pièce bleu nuit ailleurs, rayons de lune aux bords doux |
| Tapis | Grandes vagues reprises du dessin `rail.webp` du projet ; la rose des vents est partie |
| Table | Bois verni avec veines et nœuds, attaches de laiton courbes avec rivets, socle du dé en laiton et velours, paquet et jetons plus nets |
| Cabine | Pluie plus fine et variée, tonneaux cerclés de fer, caisses et poutres assemblées |
| Pirates | Liseré bleu découpé remplacé par une lumière douce à l'intérieur du contour |

- Défauts anciens corrigés au passage : le halo des lanternes coupait en deux les pirates penchés en arrière ; l'attache de laiton placée sous le total de la main gênait sa lecture.
- Fichiers : `src/table3d/{Cabin,Captains,Cel,Decor,Game,Ink,Props,World}.tsx`, `src/table3d/{shapes,stage,textures}.ts` ; nouveaux `src/table3d/{Halo.tsx,surfaces.ts}` et `public/assets/table/waves.webp` (138 Ko) ; tests `shapes` ; docs 03 et 07.
- Outils : guides Three.js lus pour la lumière, la composition, les formes, la pluie et la fluidité ; `threejs-devtools` pour peser la scène avant et après. Non utilisés, parce qu'ils visent le réalisme ou créent des modèles qui ne vont pas avec l'encre : Blender, `prop-forge`, `realistic`, `photorealistic-materials`, `dollkit`, `mesh-miser`, `procedural-texture-generation`, `blender-image-to-3d`. `img2threejs` : son contrôle de départ ne marche pas sous Windows. Aucune image générée, aucun crédit dépensé.
- Commandes, sur la version finale : `tsc --noEmit`, `eslint src`, `vitest run` (545 tests sur 545, dont 5 nouveaux) et `next build` : réussis.
- Observé dans Chrome, sans erreur :
  - Version finale, à 6 : une manche entière jusqu'au gagnant en 1600×900 et 390×844 ; trois manches entières et le début d'une quatrième en 1440×810 ; une demi-minute de jeu en 1366×768, 1920×1080, 768×1024 et 360×640.
  - Compilation juste avant, qui ne diffère que par l'intensité de la lumière sur les pirates : 2 et 4 joueurs sur PC et téléphone, téléphone tourné en pleine partie (la scène reste affichée sur chaque image), animations réduites du système, table peinte de secours, page `/essai-3d`.
  - Poids de la scène, lu avec `threejs-devtools` : 145 dessins par image au lieu de 325, environ 49 000 triangles au lieu de 88 000.
  - Cadence, ancienne et nouvelle version mesurées en alternance alors que d'autres programmes occupaient le processeur : PC 131 images par seconde pour les deux ; téléphone simulé, processeur ralenti quatre fois : 32 à 33 au lieu de 25 à 28, trois mesures de chaque.
- Relecture par un second agent : un défaut grave (en tournant un téléphone, la scène pouvait s'effacer le temps de dessiner l'autre tapis) et deux moyens (contour des montures, épaisseur d'encre des caisses), corrigés.
- Limites :
  - Sur PC, l'annonce de Renji cache un instant la lanterne de droite.
  - Sur un téléphone de 360 pixels de large, le haut de la lanterne de droite passe derrière le bouton des réglages.
  - La table peinte de secours n'a pas changé.
- Non testé : vrai téléphone, Safari, Firefox.
- **À valider par Sofiaan** : l'ensemble du rendu. Le site de test en ligne montre toujours la version d'avant.
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie.
- Prochaine action concrète : Sofiaan regarde le rendu, puis valide ou corrige.

## 1er janvier 2027 — Nouveau rendu en ligne (même branche)

- **Demandé par Sofiaan** : « Oui », à la question de mettre le nouveau rendu sur le site de test.
- Code en ligne : commit `2c06917`, avec les mêmes `vercel.json` et `.vercelignore` que la première fois. Commande : `vercel deploy --prod`, compilation réussie.
- Observé en ligne, dans Chrome :
  - Le site répond, la consigne « ne pas afficher dans les moteurs de recherche » est présente, le nouveau tapis est servi.
  - À deux, PC et téléphone simulés : nouveau décor affiché des deux côtés, aucune erreur.
  - À six, cinq joueurs pilotés par le réseau et un téléphone simulé, trois manches complètes : 219 messages contrôlés, aucune carte secrète, aucune erreur. Réponse en 56 ms le plus souvent, 869 ms au pire.
  - Journal du serveur des minutes de test : 13 lignes classées « erreur », toutes le même avertissement de la bibliothèque Postgres que la première fois ; chaque requête concernée a répondu 200. Aucune erreur du jeu.
- Limite : en ligne, le bouton « Quitter la salle » et le chrono touchent le haut d'une lanterne.
- Non testé : vrais téléphones, Safari, Firefox.
- Commit : cette section est commitée seule, à la demande de Sofiaan. `vercel.json` et `.vercelignore` ne sont toujours pas commités.
- Prochaine action concrète : Sofiaan joue avec ses amis et dit ce qui gêne.

## 1er janvier 2027 — Écrans avant la table et moment du gain (même branche)

- **Demandé par Sofiaan** : « passe à la suite des améliorations graphiques », puis, photo à l'appui : « Sur le menu personnalisation on voit pas le perso et parfois on retrouve cette silhouette en jeu ».
- **Fait, à valider** :
  - Écrans avant la table (solo, salles, salle d'attente, « Passer le pont », passage de l'appareil, règles, historique) : même langage que le menu et l'éditeur, à la place des boîtes beiges. Le pirate du joueur reste à l'avant jusqu'à la table. En solo, le nombre de joueurs se choisit sur les visages de l'équipage.
  - Gain d'une manche : la pièce s'assombrit, le gagnant s'avance dans un rayonnement d'encre dorée. Le dernier capitaine en lice le garde à la fin de la partie.
  - Annonces placées entre la lanterne et le titre : la limite « l'annonce de Renji cache la lanterne », notée plus haut, est levée.
- **Silhouette sans couleurs** : ne peut plus venir du chargement des dessins. À confirmer sur le portable de la photo.
  - Mécanisme reproduit sur la version en ligne : chaque dessin était demandé deux fois, une pour l'image et une pour la lumière (19 fichiers, 34 demandes). Sur la table peinte, des dessins retardés de 2,5 secondes suffisent à faire apparaître une silhouette. Celle de l'éditeur, qui reste, a été obtenue en faisant échouer les images seules : le navigateur ne les redemande jamais.
  - Supposé à ce moment-là, et démenti ensuite (voir « La lumière n'efface plus les pirates ») : c'est ce qui s'est passé sur ce portable. Une coupure totale du réseau, elle, laissait une place vide et pas une silhouette. Si la silhouette y revient après mise en ligne, les dessins sont chargés mais pas peints par cette machine : regarder alors l'accélération graphique de Chrome.
  - Correction dans `src/avatar/pictures.ts` : une seule demande par dessin (27 fichiers, 27 demandes), répétée jusqu'à ce qu'elle aboutisse. Un capitaine s'affiche entier ou pas encore, et la lumière jamais sans lui. La table 3D redemande aussi ses dessins, trois fois, avant de laisser la place à la table peinte.
  - Vérifié : réseau coupé 4 secondes à l'ouverture, 5 secondes à l'entrée en partie (47 demandes ratées), dessins retardés de 2,5 secondes : aucun fantôme, tous les capitaines reviennent. 40 changements d'option dans l'éditeur sans que le grand pirate ne clignote. Demande unique mesurée dans Chrome seulement.
- Aucune règle, aucun dessin de pirate, aucune donnée envoyée aux joueurs n'a changé. Aucune image générée, aucun crédit dépensé.
- Fichiers : nouveaux `src/ui/{Setup,Utility}.tsx`, `src/ui/Setup.test.tsx`, `src/avatar/pictures.ts` et son test ; `src/avatar/PirateAvatar.tsx` ; `src/ui/{Centre,Drawer,HitStayApp,Home,HomeArt,OnlineRoom,Seat}.tsx`, `src/ui/{explain,motion}.ts` ; `src/table3d/{Cabin,Game,World}.tsx`, `src/table3d/{layout,link,stage,textures,useTable3d}.ts` et leurs tests ; `src/app/{deep,effects,globals,home,phone,scene}.css` ; `src/i18n/hitstay.ts` ; docs 03 et 07.
- Commandes, sur la version finale : `tsc --noEmit`, `eslint` sur les fichiers modifiés, `vitest run` (566 tests sur 566) et `next build` : réussis.
- Observé dans Chrome, sans erreur :
  - Écrans avant la table : rien ne déborde en 1600×900, 768×1024, 844×390, 390×844, 360×640 et 320×568 ; en 1024×768, solo et « Passer le pont » seulement.
  - Gain à 2, 3 et 4 joueurs : par la meilleure main, par abandon, avec tapis ; effets coupés ; table peinte de secours ; fin de partie sur PC, téléphone et téléphone couché.
  - Après un gain, la pièce retrouve sa lumière à la manche suivante et dans une nouvelle partie.
  - À six : sur PC, une manche entière gagnée à deux, chacun avec son rayonnement et sa part du pot ; sur téléphone, deux manches entières (avant la dernière réécriture du chargement des dessins).
  - En ligne, en local, à deux : salle créée, table 3D des deux côtés, aucune carte secrète dans les 51 messages contrôlés.
  - Cadence : PC 164 images par seconde, et 165 pendant le gain. Téléphone simulé, processeur ralenti quatre fois : 30 et 33, contre 29 et 39 pour une version plus ancienne de deux commits, mesurées en alternance ; la version précédente, elle, n'a pas été remesurée le même jour (32 à 33 notées plus haut). Un autre jeu occupait le processeur à 100 % : ces chiffres varient beaucoup. Mesures prises avant la correction de la silhouette.
- Relecture par un second agent : un défaut grave (sur la table peinte, des jetons en vol traversaient l'écran de fin) et deux petits (mer en retard d'une image sans effets, pièce encore sombre au début de la partie suivante), corrigés et revérifiés. Une seconde relecture, sur la silhouette, a montré qu'une première correction vidait le capitaine à l'ajout d'un accessoire et perdait les cheveux sous un chapeau : refaite autrement, puis relue ; deux petits défauts restants corrigés et les mêmes pannes rejouées sur la version finale.
- Limites : un capitaine dont un seul dessin n'arriverait jamais resterait absent, là où il s'affichait avant en morceaux ; les 200 dessins possibles existent, et un test le vérifie. Dans la salle d'attente, un nom long est coupé par des points de suspension. À l'ouverture du jeu, sur ce PC saturé, le menu se fige de 1 à 4 secondes le temps que Chrome ouvre la carte graphique (cause mesurée au format PC seulement). En téléphone simulé, des blocages de 6 et 18 secondes sur l'ancienne version, de 11 et 16 secondes sur la nouvelle. Sur ce même format, la table 3D de la nouvelle version n'était pas prête après 12 secondes dans 2 lancements sur 6, contre 0 sur 2 pour l'ancienne, dont une page a planté : cause non trouvée, à contrôler sur un vrai téléphone. Une correction essayée dans `src/ui/Sea.tsx` n'apportait rien : retirée. À remesurer sur un PC libre.
- Non testé : vrai téléphone, Safari, Firefox, le portable de la photo ; gain réparti entre plusieurs pots, observé à l'écran.
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie.
- Prochaine action concrète : Sofiaan regarde les écrans et le gain, puis valide ou corrige ; il contrôle la silhouette sur le portable de la photo, une fois cette version en ligne.

## 1er janvier 2027 — Mise en ligne des écrans et du correctif de la silhouette

- **Demandé par Sofiaan** : « Pousse et commit que je puisse tester sur le site vercel stp ».
- Code en ligne : commit `e97bdcf`, avec les mêmes `vercel.json` et `.vercelignore` que les fois précédentes, toujours pas commités. Commande : `vercel deploy --prod --yes`, compilation réussie.
- Observé sur le site, dans Chrome :
  - Réseau coupé 2,5 secondes à l'ouverture : le pirate revient entier dans l'éditeur, et la table 3D s'ouvre.
  - Dessins retardés de 2,5 secondes, sur la table peinte : aucune silhouette ; 27 fichiers, 27 demandes.
  - À deux, un PC et un téléphone simulé : salle créée, table 3D des deux côtés, une manche jouée jusqu'au gain, aucune erreur.
- Non testé : le portable de la photo, vrai téléphone, Safari, Firefox.
- Résultat : la silhouette est revenue sur ce portable, au menu comme en partie. Suite dans la section suivante.

## 1er janvier 2027 — La lumière n'efface plus les pirates

- **Demandé par Sofiaan** : « Toujours pareil ça s'affiche pas », puis « Même en partie », avec deux photos du portable.
- Démenti : la silhouette ne venait pas du chargement. Cette version n'allume un pirate qu'une fois tous ses dessins arrivés, et elle y était encore.
- Observé sur les photos : les vignettes sans lumière s'affichent, les pirates éclairés jamais ; on voit le décor à travers, et pas un pirate pâle. Le dessin est donc effacé, pas recouvert.
- Supposé : la lumière était posée en `mix-blend-mode: overlay`, qui fait relire par la carte graphique ce qu'elle vient de peindre ; celle de ce portable n'y arrive pas. Jamais reproduit ici : douze réglages de Chrome essayés (moteurs de rendu, sans carte graphique, profils de couleur), tous corrects, mais tous sur la même carte ou sans carte.
- Fait :
  - La lumière est faite de deux copies du dessin, teintées par des courbes (`Lights` dans `PirateAvatar.tsx`) et posées normalement au-dessus du dessin, qui reste entier dessous.
  - L'éclair d'un tapis passe de `soft-light` à `screen`, pour la même raison.
  - Un test interdit tout autre mode de fusion que `screen` dans les feuilles de style.
- Observé :
  - Même instant, ancienne lumière contre nouvelle : écart moyen de 1,5 sur 255 au menu et 0,3 à la table.
  - Lumière cassée exprès (copies cachées, puis courbes retirées) : le pirate reste entier, au menu, avec un chapeau, à la table et en téléphone simulé.
  - Table peinte à six : 128 images par seconde, et 46 sans carte graphique, comme avant.
  - Coupures réseau, 40 changements dans l'éditeur et partie en ligne à deux rejoués : aucun pirate absent, aucune erreur. 569 tests sur 569.
- Relecture par un second agent : rien de grave. Ajouté à la suite : les navigateurs plus anciens reçoivent aussi la découpe du liseré de lumière, sans quoi il peindrait tout le pirate (non testé sur un tel navigateur).
- Firefox : menu seul, vérifié sur une image, pirate éclairé et entier.
- Non testé : le portable des photos, vrai téléphone, Safari, une partie dans Firefox.
- Ouvert : ce portable joue encore sur la table peinte à la deuxième manche. La table 3D n'y a donc pas pris le relais, sans que la raison soit connue.
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie.
- Mise en ligne : commit `fbe6a09`, à la demande de Sofiaan, avec la même commande et les mêmes réglages que les fois précédentes. Observé ensuite sur le site, dans Chrome : plus aucun mode de fusion autre que `screen`, pirates entiers au menu et à la table peinte à six, y compris lumière cassée exprès ; à deux, un PC et un téléphone simulé, une manche jouée jusqu'au gain sans erreur.
- Prochaine action concrète : Sofiaan regarde le menu et une partie sur ce portable, et envoie le haut de la page `chrome://gpu` pour comprendre pourquoi la table 3D ne s'y lance pas.

## 1er janvier 2027 — La table 3D se rapproche de l'image de référence

- **Demandé par Sofiaan** : « passe à la suite des améliorations graphiques ».
- Fait :
  - Cabine : les planches, caisses et cordages construits en 3D sont remplacés par la cabine peinte, avec la mer, la pluie, la lune et l'éclair derrière les fenêtres (`Room` dans `Cabin.tsx`). L'éclair de la scène et celui du ciel tombent ensemble.
  - Table : plus longue vers le joueur (`near` dans `layout.ts`), tapis plus sombre, filets or retirés.
  - Dé sur sa pointe, un seul chiffre, une ombre ronde dessous (la vraie ombre était un carré détaché du dé) ; pioche et pot plus gros ; dos de carte bleu nuit (`card-back-flat.webp`, tiré de `card-back.webp`, qui n'est pas modifié).
  - Nombre de la pioche et montant du pot placés par `wordsOf`, à droite sur PC, dessous sur téléphone.
  - Ciel calme (`storm-calm.webp`) repeint là où l'éclair avait été effacé : il restait un rectangle flou.
  - Code retiré avec ce qu'il dessinait : cordage, tonneau, caisse, poutres, lumière de lune. Plus de lignes retirées qu'ajoutées.
- Corrigé en route : à deux et à six sur PC, la pioche couvrait la mise du capitaine de gauche ; sur téléphone couché, le montant du pot sortait de l'écran ; l'annonce à l'encre mordait le crâne du capitaine agrandi. Les deux premiers ont leur test.
- Observé, dans Chrome, version compilée :
  - PC 1672×941, 1440×810 et 1366×768, tablette 820×1180, téléphone simulé debout 390×844 et 360×640, couché 844×390 et 740×360, de deux à six capitaines selon l'écran : rien ne se recouvre, aucune erreur. Après le dernier réglage des piles sur téléphone, seuls 390×844, 740×360, 1366×768 et le PC à six ont été repris en photo ; les autres tailles reposent sur les tests.
  - Effets coupés : douze secondes filmées, aucun éclair. Table peinte de secours sans WebGL et page `/essai-3d` : affichées.
  - En ligne à deux, sur ce PC, un PC et un téléphone simulé : une manche jouée jusqu'au gain, aucune erreur.
  - Images par seconde contre la version en ligne `fbe6a09` : PC 127 contre 128 ; PC ralenti quatre fois, entre 24 et 47 contre 23 et 41 ; téléphone simulé ralenti quatre fois, 36 et 39 contre 31 et 34. La mesure ralentie varie beaucoup d'un passage à l'autre : elle ne montre pas de perte, pas de gain prouvé non plus.
  - Tests : 628 sur 628, types et lint sans remarque.
- Relecture par un second agent et second avis : rien de grave, aucune carte secrète exposée. Corrigé à la suite :
  - Sur téléphone à cinq ou six, une longue main posait sa mise quelques pixels sur la pioche ou les jetons. Les piles sont avancées ; un test le vérifie sur les neuf formats, de deux à six capitaines, de trois à neuf cartes et pour tous les pots. Il échoue bien avec l'ancien réglage.
  - L'éclair pouvait se voir deux fois, en miroir, sur un écran très large.
  - Éclat de dorure en trop au bas du dos de carte ; paramètre inutilisé retiré.
- Limites connues, sur la page d'essai seulement : le décor peint ne tourne pas avec la table, et les vagues du tapis y sont un peu tassées. La caméra du jeu ne bouge jamais.
- Non testé : vrai téléphone, Safari, Firefox, le portable des photos. Ce portable joue sur la table peinte : rien de ce travail ne s'y verra tant que la 3D ne s'y lance pas.
- Avis de Sofiaan sur les images avant / après : « Niquel push ».
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie. C'est `394c9c0`.
- Mise en ligne : 1er janvier 2027, à la demande de Sofiaan, le site de test montre `394c9c0`. Observé sur le site : partie solo à six sur PC, manche en ligne à deux (PC et téléphone simulé) jouée sans erreur, 3D affichée sur les deux.
  - Un essai sur téléphone simulé, lancé juste après la mise en ligne avec plusieurs navigateurs à la fois, n'a pas atteint la table en 20 s. Non reproduit en 13 essais, dont réseau lent et processeur ralenti. Cause non établie, la surcharge de la machine de test est supposée.
  - Sur un réseau très lent (1,6 Mb/s, processeur ralenti six fois), la 3D n'était pas arrivée après 23 s : la table peinte s'affiche et permet de jouer.
- Prochaine action concrète : essayer le site sur un vrai téléphone.

## 1er janvier 2027 — Pouvoirs à débloquer, et tapis refait

- **Demandé par Sofiaan** : une jauge de spécial par joueur, une signature visuelle par pouvoir, l'animation de tapis refaite. Rien publié sans son accord.
- État initial : commit `394c9c0`. Sauvegarde : étiquette locale `sauvegarde-avant-pouvoirs`, non poussée.
- Décisions de Sofiaan :
  - Le brief « Le Pacte des marées » est introuvable dans le dépôt et les dossiers accessibles. Sofiaan a choisi « Pars sur ta lecture » : les six règles ci-dessous sont donc **proposées par Claude, à valider en jouant**.
  - « Chacun choisit » : chaque joueur prend son pouvoir avant la partie, jamais deux fois le même à une table.
- Règles des six pouvoirs (`src/hitstay/powers.ts`) :
  - Second souffle : un HIT vient de faire dépasser la limite ; la carte est rendue, la main reste.
  - Fausse donne : deux cartes identiques ; l'une part contre la deuxième carte de la pioche (la première peut avoir été vue par la Vigie). Secret jusqu'à l'abattage.
  - Vétéran : une carte de plus au départage, proposé avant le paiement et seulement si le pot principal change.
  - Dernier mot : les dernières mises viennent de se fermer ; une relance les rouvre.
  - Vigie : voir seul la prochaine carte. La table voit l'usage, jamais la carte.
  - Contre-courant : un −1 compte +1 pour la manche. Secret si ce −1 est caché.
  - Une main couchée, jamais montrée, n'est jamais racontée à la table.
- Jauge (`src/hitstay/gauge.ts`, valeurs réglables) : 6 crans, +1 pour une décision volontaire, +1 pour une main valide à l'abattage, +1 pour la limite exacte. Une seule utilisation par partie, le mode classique n'a ni jauge ni pouvoir.
- Tapis, cause du bug, filmée avant correction : aucun événement « tapis » n'existait. Le mot, l'éclair, la plaque et les jetons le devinaient chacun de leur côté. Un tapis en suivant qui fermait les mises n'était pas annoncé et ouvrait les mains pendant l'éclair ; sur trois tapis rapprochés, seuls les derniers jetons partaient et le pot restait en retard ; un tapis sur l'ante ne montrait rien.
- Tapis, correction : le moteur date le passage à tapis (`allInAt`), et une seule séquence le raconte (`AllIn.tsx`, `AllInInk.tsx`, `allin.css`). L'ancienne est retirée. La règle des mises et les pots secondaires ne changent pas.
- Fichiers : `src/hitstay/{gauge,powers,hands,aiPowers}.ts`, `src/ui/{PowerMark,PowerOffer,PowerPicker,Signature,Told,AllIn}.tsx`, `src/table3d/{Signature,AllInInk}.tsx`, `src/app/{powers,allin}.css`, `src/i18n/powers.ts`, `public/assets/powers/` (330 Ko, dessinés par `tools/power-art/draw.py`), et les fichiers du moteur, du serveur et de la table qui les appellent.
- Observé, version compilée, Chrome sur ce PC :
  - Tests : 702 sur 702 ; types et lint sans remarque.
  - En ligne de deux à six : toutes les réponses du serveur contrôlées (plus de 8 000), aucune carte cachée ni pouvoir secret envoyé à un adversaire. Un effet ne se rejoue pas après un rechargement ni une coupure.
  - Solo, appareil partagé et classique, sur PC et téléphone simulé : parties jouées sans erreur, aucune aura bloquée, jetons conservés. Un vrai double clic ne dépense qu'une fois.
  - Images par seconde à six : PC 109 pendant un tapis, 127 à 129 pendant un pouvoir, 130 au repos ; téléphone simulé ralenti quatre fois, 75 à 83 et 60 à 120, contre 122 au repos.
- Équilibre, parties entières entre ordinateurs :

  | Joueurs | Parties | Manches par partie | Manche du déblocage | Joueurs débloqués | Pouvoirs utilisés par partie |
  |---|---|---|---|---|---|
  | 2 | 150 | 34 | 5,1 | 100 % | 1,9 |
  | 4 | 72 | 44 | 5,0 | 84 % | 2,8 |
  | 6 | 54 | 66 | 5,1 | 64 % | 3,3 |

  Les joueurs jamais débloqués ont tous été éliminés entre les manches 1 et 6 (médiane : 3 à quatre, 2 à six), sauf trois vainqueurs de parties finies en 2 ou 3 manches. Aucun joueur resté en jeu ne reste sans pouvoir.

  Un pouvoir débloqué sert dans 84 à 93 % des cas. Le Vétéran est le moins utilisé (59 à 66 %), car il n'apparaît que s'il change le pot. De vrais joueurs peuvent donner d'autres chiffres.
- Relecture par d'autres agents, corrigé à la suite : une Fausse donne pouvait prendre la carte vue par la Vigie ; une trace de pouvoir secret pouvait rester au passage d'un appareil partagé ; l'effet n'était pas dit aux lecteurs d'écran.
- Le Pavillon fantôme, le Ressac et la Brume n'existent pas dans le code ni dans les documents : le retour d'un éliminé n'a pas pu être joué. Un test vérifie qu'un éliminé garde sa jauge, y compris après une sauvegarde.
- À trancher : un pouvoir secret utilisé puis couché n'est jamais annoncé. Les adversaires voient donc encore « prêt » sur un pouvoir dépensé.
- Non testé : vrai téléphone, Safari, Firefox, le portable des photos, des parties entre vraies personnes.
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie. C'est `e5f7f56`.
- Mise en ligne : 1er janvier 2027, à la demande de Sofiaan, le site de test montre `e5f7f56`. Le premier essai a été refusé (« Not authorized »), le second est passé avec le même compte ; cause non établie. Observé sur le site, dans Chrome : 23 manches en solo à six sur PC, 19 manches en ligne à trois, 1 047 réponses contrôlées, aucune fuite, aucune erreur ; menu affiché sur PC et téléphone simulé.
- Prochaine action concrète : Sofiaan joue sur le site et valide ou corrige les six règles.

## 1er janvier 2027 — Table, dé, pioche et pot plus proches de la référence

- **Demandé par Sofiaan** : « passe à la suite des améliorations graphiques ». Rien publié sans son accord.
- État initial : commit `5175a67`. Écarts choisis en comparant le jeu à `presentation/personnages-en-action/reference.jpg`.
- Table (`Props.tsx`, `shapes.ts`, `surfaces.ts`) :
  - Un plateau de bois large au fond porte les cartes des capitaines. Il reste étroit sur les côtés, où le tapis s'étale, comme sur la référence. Le fil de laiton intérieur est retiré.
  - Bois plus sombre, tapis plus profond, vagues plus nettes et déplacées vers les côtés libres.
  - Le veinage du bois suit la distance et non plus l'angle : il s'étirait sur les longs côtés.
- Dé, pioche et pot (`layout.ts`, `shapes.ts`, `textures.ts`) :
  - Agrandis : échelle 1,06 vers 1,4 sur PC, 0,95 vers 1,12 sur téléphone.
  - Le dé 3D reprend la forme du dé dessiné : il tient sur sa pointe, avec des arêtes de laiton et une ombre.
- Lisibilité :
  - Chaque mise est écrite sur une plaque sombre, au bas des cartes.
  - Les annonces se placent à côté de la tête de celui qui parle, jamais sur un visage (PC).
  - Sur téléphone droit, « Stay » et « Couché » sont dans la plaque du joueur. Ils couvraient la bouche des capitaines.
  - Quatre cartes tiennent sur une seule rangée sur PC.
- Jetons lancés (`flightAt`, `ThrownChip`) : ils partent de la mise et non plus du buste, et glissent à plat au ras du tapis. Filmé sur une mise à trois et deux tapis, à trois et à cinq : ils ne couvrent plus les cartes des autres joueurs. Un test le vérifie de deux à six joueurs sur neuf formats d'écran. Pendant un tapis, un jeton peut encore passer un court instant devant les cartes de celui qui le fait.
- **Défaut trouvé et corrigé, ajouté par `e5f7f56`** (`mood.ts`, `useStaging.ts`) : au moment d'un tapis, si l'appareil se figeait un instant, le temps entre deux images devenait négatif et le zoom sortait de ses bornes. Mesuré dans Chrome ralenti six fois : zoom à 0,654 au lieu de rester entre 1 et 1,018, soit une table réduite d'un tiers pendant quelques images. Après correction : 1 à 1,018.
  - Repéré parce que la table avait disparu dans une partie de contrôle jouée en accéléré. Cette disparition complète venait de l'outil de test (horloge de la page accélérée, mais pas la date des images) : elle n'a jamais été vue à vitesse réelle. Les retours à la table peinte vus en accéléré ont la même cause.
- Observé, version compilée, Chrome sur ce PC :
  - Tests : 769 sur 769 ; types et lint sans remarque.
  - En ligne à trois, avant le dernier réglage des jetons : 19 manches, 820 réponses du serveur contrôlées, aucune carte secrète envoyée à un adversaire, aucune erreur.
  - Solo à 3, 4, 5 et 6, partagé classique à 2, sur PC, téléphone droit et téléphone couché simulés : aucune erreur. Rejoué sur la version définitive : solo à cinq sur PC et à quatre sur téléphone.
  - En mouvement réduit, sur PC et 320 × 568 : table, dé et son chiffre, cartes, mises et pot affichés.
  - Images par seconde, même partie à six, version en ligne puis nouvelle : 166 et 166 sur PC, le plafond de la mesure : aucune des deux ne descend en dessous. Sur téléphone simulé ralenti quatre fois, quatre mesures chacune : 34 à 61 puis 29 à 49 au repos, 47 à 68 puis 43 à 71 pendant un tapis. Les écarts entre deux mesures identiques sont trop grands pour détecter une différence. Ces chiffres viennent d'une vraie partie : ils ne se comparent pas à ceux de la section précédente, mesurés sur une table de contrôle.
- Reste à faire pour se rapprocher de la référence : éclairage de la cabine, corde et grande lanterne au premier plan, grain de parchemin sur les cartes.
- Limites connues :
  - Téléphones de 375 × 667 et moins : les plaques de noms couvrent une partie des cartes. À 320 pixels de large, « Couché » passe encore à la ligne dans la plaque.
  - Téléphone couché : un mot court (« Hit », « Stay ») peut encore passer devant la bouche d'un capitaine.
- Non testé : vrai téléphone, Safari, Firefox.
- Commit : celui qui porte cette section, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`. Les réglages de mise en ligne n'en font pas partie. C'est `af170d7`.
- Mise en ligne : 1er janvier 2027, à la demande de Sofiaan, le site de test montre `af170d7`. Observé sur le site, dans Chrome : 12 manches en ligne à trois, 673 réponses contrôlées, aucune carte secrète envoyée à un adversaire ; solo à six sur PC et à quatre sur téléphone simulé, sans erreur ; zoom du tapis entre 1 et 1,018 sur un appareil ralenti six fois.
- **Validé par Sofiaan** sur son téléphone, site de test en `af170d7` : « Sur téléphone c'est niquel ». Modèle et navigateur non précisés.
- Prochaine action concrète : éclairage de la cabine, corde et grande lanterne au premier plan, grain de parchemin sur les cartes.

## 2 janvier 2027 — Bouton « Tuto » : le jeu, les cartes, les pouvoirs

- **Demandé par Sofiaan** : « un bouton tuto pour le jeu et les pouvoir et cartes spéciale ».
- Le bouton :
  - Sur l'accueil, il remplace « Règles ».
  - En partie sur PC, il est visible sous le nom du navire. Sur téléphone, il est la première ligne du menu ⚙, faute de place.
- Le contenu (`src/i18n/tutorial.ts`, `src/ui/Tutorial.tsx`, `src/ui/TutorialArt.tsx`, `src/app/tutorial.css`) : 17 pages illustrées, en français et en anglais, en trois chapitres.
  - Le jeu : but, limite, trois cartes, mises, HIT et STAY, abattage. La page HIT ou STAY se joue : on pioche et on voit sa somme changer.
  - Les cartes : paquet, −1, 7, −1 retourné. **Aucune carte n'a été inventée** : « cartes spéciales » a été compris comme les cartes du paquet qui sortent de l'ordinaire.
  - Les pouvoirs : la jauge, puis les six pouvoirs, avec les mêmes phrases que pendant la partie.
- Les exemples ne peuvent pas contredire les règles : les nombres viennent du moteur, le vainqueur montré est celui que le moteur désigne, et un test vérifie que les mains existent dans le paquet.
- L'ancien panneau « Règles » est retiré ; son contenu est dans le tuto. L'historique n'a pas bougé.
- Observé, version compilée, Chrome sur ce PC : les 17 pages, en français et en anglais, sur PC, téléphone droit, téléphone couché et 320 × 568 simulés, sans rien qui dépasse ni se recouvre. Ouvert et fermé pendant une partie à six : la table est toujours là. Flèches et Échap fonctionnent.
- Limite connue : sur téléphone, après fermeture au clavier, le curseur ne revient pas sur le bouton, qui était dans le menu refermé.
- Non testé : vrai téléphone, Safari, Firefox, un vrai lecteur d'écran.
- Commit : `6d4581e`, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`.

## 2 janvier 2027 — Cabine, cordes, grande lanterne et parchemin

- **Demandé par Sofiaan** : « Ouais », en réponse à la suite graphique proposée.
- Cabine (`Cabin.tsx`) : le bois est plus sombre, et chaque lanterne l'éclaire par paliers, comme un aplat de pinceau. La lumière suit la lanterne quand elle se balance.
- Grande lanterne : sur PC, celle de droite est une fois et demie plus grande et coupée par le haut de l'image, comme sur la référence. Sur téléphone, les deux gardent leur taille.
- Cordes (`rope.ts`, `Decor.tsx`) : trois brins torsadés, derrière les têtes. Elles remplacent le trait noir qui tenait les lanternes.
  - **Écart avec ce qui était annoncé** : la corde en bas à gauche de la référence a été essayée puis retirée. La main du joueur la cachait, et elle couvrait la ferrure.
- Cartes : nouveau papier `card-parchment.webp`, calculé à partir de `card-face.webp`, qui n'est pas modifié. Contraste calculé au plus sombre du papier : 13,8 pour les chiffres noirs, 5,3 pour le −1 rouge.
- Corrigé en passant (PC) : quand la main dépassait la limite, le total recouvrait le mot « Limite ».
- Observé, version compilée, Chrome sur ce PC :
  - Tests : 778 sur 778 ; types et lint sans remarque.
  - En ligne à trois, rejoué sur la version définitive : 994 réponses du serveur contrôlées, aucune carte secrète envoyée à un adversaire, aucune erreur. Ce test joue en accéléré et affiche la table peinte ; à vitesse réelle, à deux, c'est bien la table 3D.
  - Solo à cinq sur PC (13 manches) et à quatre sur téléphone simulé (11 manches), avant le dernier réglage des cordes : aucune erreur. Mouvement réduit : tout reste affiché.
  - Solo à six dans des fenêtres de 1280 × 800, 1024 × 768, 1000 × 1000 et 900 × 1200 : le bout d'une corde flottait dans les fenêtres hautes ; les cordes montent maintenant au-dessus de l'image.
  - Images par seconde, même partie à six. PC, deux mesures chacune : 127 et 128 avant, 128 et 130 après. Téléphone simulé ralenti quatre fois, trois mesures chacune : 22 à 27 avant, 27 à 35 après, au repos ; 28 à 33 puis 27 à 39 pendant un tapis. Pas de ralentissement visible, mais ces mesures varient trop pour détecter un petit écart. Une première version des cordes, en deux pièces par lanterne, semblait un peu plus lente ; elles ont été réunies.
- Non testé : vrai téléphone, Safari, Firefox.
- Commit : `2f3e3be`, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`.
- Mise en ligne : 2 janvier 2027, à la demande de Sofiaan, le site de test montre `2f3e3be`, donc le tuto et le décor. Observé sur le site, dans Chrome : solo à six sur PC et sur téléphone simulé, tuto parcouru jusqu'à la dernière page puis fermé en pleine partie, sans erreur ni fichier manquant ; en ligne à deux, 140 réponses du serveur contrôlées, aucune carte secrète envoyée à un adversaire.
- Prochaine action concrète : Sofiaan regarde le tuto et le nouveau décor, sur PC et sur son téléphone.

## 2 janvier 2027 — Mer démontée, rebord verni, dé en ivoire, pirates qui respirent

- **Demandé par Sofiaan** : « passe à la suite des améliorations graphiques ». **Les quatre choix sont une proposition de Claude**, faite en comparant le jeu à l'image de référence, zone par zone.
- État initial : `e539917`.
- Mer (`sea.ts`, `Cabin.tsx`) : trois rangs de vagues déferlantes derrière les vitres, avec écume et embruns. Calme au début, elles grossissent avec ce qui est en jeu, jusqu'à la tempête sur un tapis. L'horizon est un peu plus haut, pour qu'on voie la mer entre les têtes.
- Lumière : les lanternes éclairent le bois d'un peu moins loin, et la grande lanterne ne met plus de brume brune sur la vitre et la lune.
- Rebord de la table (`stage.ts`, `Cel.tsx`) : verni. Les deux lanternes s'y reflètent en traits qui suivent le fil du bois et bougent quand elles se balancent.
- Dé : les faces sans chiffre sont claires, comme de l'ivoire, au lieu de brunes. Le chiffre est plus grand d'un cinquième ; de 10 à 12, d'un huitième.
- Pirates (`Captains.tsx`) : la poitrine se soulève et porte la tête ; les cheveux, cols et nattes bougent dans le courant d'air, un peu plus quand l'enjeu monte. Le visage n'est jamais déformé. Aucun trait n'est dessiné par le code : pas de clignement d'yeux, faute de dessin approuvé.
- Sans animations : la mer, les reflets, les pirates et les cheveux restent immobiles ; deux images prises à 1,5 seconde d'écart sont identiques.
- Observé, version compilée, Chrome sur ce PC :
  - Tests : 778 sur 778 ; types et lint sans remarque. Ces changements sont visuels : aucun test nouveau ne les couvre.
  - En ligne à trois, en accéléré : 604 réponses du serveur contrôlées, aucune carte secrète envoyée à un adversaire, aucune erreur.
  - Solo à six : PC, téléphone simulé droit et couché, 320 × 568, et fenêtres de 900 × 620, 1024 × 768 et 1000 × 1000, sans erreur. Dé regardé de 5 à 12.
  - Images par seconde sur PC, une mesure chacune : 130 avant, 131 après. Téléphone simulé ralenti quatre fois : 28 à 59 avant, 28 à 56 après, au repos ; 36 à 71 avant, 35 à 52 après, pendant un tapis. Ces mesures varient trop pour conclure. Deux mesures plus précises, table au repos, ne montrent pas d'écart régulier : ni le temps de calcul par image, ni le coût pour dessiner la cabine et la mer.
- Limite connue : ces mesures viennent d'une carte graphique de PC. Le coût sur la puce d'un vrai téléphone n'est pas mesuré.
- Non testé : vrai téléphone, Safari, Firefox.
- Commit : `965277e`, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`.
- Mise en ligne : voir la section suivante.

## 2 janvier 2027 — Cartes lisibles sur téléphone, bots dans les salles en ligne

- **Demandé par Sofiaan** : en ligne, choisir le nombre de joueurs, « et que […] les espaces vides de joueurs soient comblés par des bots » ; sur téléphone droit, pouvoir lire les cartes révélées des autres « à partir de 2-3 » cartes, pour calculer ce qu'ils montrent.
- État initial : `e539917`, plus le tour graphique ci-dessus, pas encore enregistré.

**Cartes sur téléphone et tablette** (`layout.ts`, `textures.ts`, `Props.tsx`, `Game.tsx`)
- Les cartes d'une main se chevauchent, et leur chiffre est en haut : la carte du dessous ne le cache jamais. Les chiffres font au moins 8,8 px de haut à l'écran, même à 6 joueurs avec cinq cartes piochées chacun ; 6,6 px sur les plus petits téléphones (320 px de large).
- La pioche, le dé et le pot sont un peu plus bas, pour laisser la place aux longues mains. Sur PC, rien ne change. La table peinte, celle des téléphones trop lents pour la 3D, était déjà lisible : elle ne change pas non plus.
- Une nouvelle règle de test vérifie la taille des chiffres de 2 à 6 capitaines, jusqu'à cinq cartes piochées chacun. Elle échouait avant la correction. Elle couvre aussi l'abattage, où toutes les cartes se montrent.
- Trouvé en regardant les images, puis corrigé : sur un écran de 320 px, la jauge de pouvoir accrochée sous le nom couvrait le haut des chiffres. Les tests supposaient une plaque de 30 px ; elle en fait 35, plus la jauge. Ils ont maintenant les tailles mesurées dans le jeu, et les mains sont un peu plus loin des noms sur ces écrans.

**Salles en ligne** (`rooms.ts`, `OnlineRoom.tsx`, `Lobby.tsx`, `crew.ts`, `ai.ts`)
- L'hôte choisit de 2 à 6 capitaines dans la salle, et peut changer d'avis jusqu'au départ. Au départ, l'équipage (Akane, Genzo, Mori, Suzu, Renji) prend les places libres. Une personne seule peut donc lancer une partie. Table complète : pas de bot.
- Pour une revanche, la place de qui est parti revient à un bot.
- Le serveur joue pour les bots, un coup à la fois, environ une seconde et demie après le coup précédent. Ils ne voient que ce qu'un joueur verrait, et leurs cartes cachées ne sont jamais envoyées.
- Trouvé en relecture, puis corrigé : une demande refusée annulait le coup que le bot venait de jouer. En recommençant, un joueur tricheur pouvait voir ce coup à l'avance et le faire rejouer jusqu'à ce qu'il l'arrange. Ce que le serveur a joué est maintenant gardé dans tous les cas ; un test le vérifie. Les bots recevaient aussi la carte qu'un joueur venait de choisir, un peu avant la table ; ce n'est plus le cas.
- **Choix de Claude, à valider** : table de 4 à l'ouverture, bots du niveau « Matelot » (celui du solo par défaut), pas d'arrivée en cours de partie, et pas de bot à la place d'une personne déconnectée en pleine partie (la table joue pour elle, comme avant).
- Une salle ouverte avant la mise à jour garde l'ancien fonctionnement.

- Observé, version compilée, Chrome sur ce PC :
  - Tests : 806 sur 806, graphismes du même jour compris ; types et lint sans remarque. Un test joue une partie entière avec trois bots contre une personne qui ne répond jamais.
  - En ligne avec des bots, un navigateur par personne : 1 personne et 5 bots, 2 et 2, 2 et 3 (dont une fois à vitesse réelle), 3 et 1. En tout 3 177 réponses du serveur contrôlées, aucune carte cachée envoyée, aucune erreur. À vitesse réelle, aucun coup de bot n'a été manqué à l'écran. En accéléré, 14 sauts de tour ont été relevés : sans doute un coup de bot suivi d'une réponse très rapide entre deux rafraîchissements de l'écran (0,9 s).
  - Salle d'attente : 1440 × 900, 390 × 844, 320 × 568 et 740 × 360, sans débordement.
  - Abattage à 6 joueurs : 390 × 844 et 320 × 568, tous les chiffres se lisent.
  - Longues mains : 360 × 740, 390 × 844, 375 × 667, 740 × 360, 820 × 1180 et 1440 × 900, de 2 à 6 capitaines, sans erreur.
- Limite connue : un bot ne joue que si au moins une personne a la partie ouverte à l'écran.
- Limite connue, écran de 320 px : à 3 joueurs, l'étiquette d'une mise peut couvrir 3 px du bord du pot ; « Couché » passe à la ligne dans la plaque.
- À regarder sur un vrai téléphone : deux chiffres côte à côte (« 2 » et « 4 ») ne doivent pas se lire « 24 ».
- Non testé : vrai téléphone, Safari, Firefox.
- Commit : `965277e`, poussé sur `essai/table-3d` à la demande de Sofiaan, sans toucher à `main`.
- Mise en ligne : 2 janvier 2027, à la demande de Sofiaan, le site de test montre `965277e`. La première tentative a été refusée (« Not authorized »), la seconde est passée sans rien changer.
  - Observé sur le site, à vitesse réelle, dans Chrome sur ce PC (téléphone simulé pour le second joueur) : 1 personne et 3 bots, 2 personnes et 2 bots. 249 réponses du serveur contrôlées, aucune carte cachée envoyée, aucune erreur. La vraie base de données est donc vérifiée, mais sur ces deux parties seulement : ni revanche, ni départ d'un joueur.
  - Sur 81 fins de tour de bot relevées aux écrans (une même fin compte une fois par joueur), un seul saut de tour à l'écran d'un joueur. Cause probable, non vérifiée : l'autre joueur de ce test répond instantanément après un bot.
- Prochaine action concrète : Sofiaan lance une salle avec un ami et un ou deux bots, sur téléphone.
