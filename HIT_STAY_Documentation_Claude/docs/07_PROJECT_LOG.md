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
