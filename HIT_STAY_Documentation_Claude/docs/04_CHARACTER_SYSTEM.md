# Character System

## Priorité
Un avatar statique de qualité, réellement personnalisable, est préférable à une animation élaborée avec un avatar figé. Deux bases homme et femme dès le départ. On ne refait pas la complexité de PACT PANIC : buste seulement, vue fixe, trois animations maximum, facultatives.

## Choix proposés au joueur
Base homme/femme, morphologies et formes de visage, teintes de peau indépendantes des traits, coiffures et couleurs, pilosité, yeux, tenues et couleurs, marques/cicatrices, accessoires (chapeau, bandeau, cache-œil, bijoux, implant). Pas d'identité ou d'origine imposée à partir de la teinte de peau. Prévoir des modèles prédéfinis modifiables.

## Pipeline art, pas de dessin par code
1. Générer deux illustrations maîtresses cohérentes d'adultes à partir de la référence V3. Canvas proposé 1024 x 1024 par buste, jusqu'à la taille, léger trois-quarts vers la caméra, pose neutre, même cadrage et repères.
2. Faire valider leur esthétique par Sofiaan. Pas de variants en masse avant cette validation.
3. Décomposer ou retoucher les illustrations en conservant leurs volumes, traits, ombres et détails. Compléter les zones normalement cachées derrière cheveux/vêtements.
4. Exporter chaque couche en PNG RGBA transparent, même canvas et orientation, coordonnées d'ancrage stables. Pas de fond imprimé ; pas de doublons de visage ou de chevelure intégrés dans la tenue.
5. Utiliser un petit manifeste d'assets (identifiant, fichier, version, base compatible, ordre, ancrages, palette/masque, zones de conflit).
6. Assembler de manière déterministe à partir de la configuration de l'avatar, sans appel au générateur pendant la partie.
7. QA à taille d'éditeur et taille de siège. Vérifier particulièrement les coins des yeux, la racine des cheveux, le cou, les cols et les zones transparentes.

Ordre de couches indicatif, à ajuster aux assets réels : cheveux arrière, peau/cou/buste, visage/yeux, marques, pilosité, tenue, cheveux avant, accessoires avant/arrière. Certains accessoires nécessitent plusieurs couches. Ne pas imposer un ordre universel incompatible avec la superposition réelle.

## Prototype de compatibilité prioritaire
Deux bases illustrées, chacune avec deux teintes compatibles, deux coiffures, deux tenues (noragi rapiécé et manteau de capitaine ou adaptation cohérente), deux marques optionnelles et un accessoire. Tester les permutations valides : pas de nouvelles illustrations générées à chaque clic.
- Même profil de configuration dans l'éditeur et autour de la table.
- Conserver les couleurs et les choix au changement de place, rechargement et reconnexion.
- Pas de défaut de raccord ou artefact visible à l'écran.
- En cas d'incompatibilité, rendre l'option indisponible plutôt que faire semblant.

## Animation
0 à 3 animations simples : respiration facultative, réaction positive, réaction négative. Changement d'expression et zoom acceptables (depuis le 30 décembre 2026 : caméra verrouillée à la table, seul le capitaine qui agit s'avance ; voir `03_ART_DIRECTION.md`). L'avatar doit conserver sa configuration. Le cadrage manga intervient à la place du rig complexe.

## Ne pas faire
Dessiner des visages géométriques en SVG pour remplacer des assets manquants ; générer des six héros figés ; reprendre le style d'une franchise ; intégrer des calques supposés compatibles sans test.

## État au 28 décembre 2026 (calques v2)
- Demandé par Sofiaan : homme plus musclé, pectoraux visibles ; femme à la silhouette plus féminine, sans être sexy ; quatre types de visage par base (caucasien, arabe, asiatique, afro), chacun jeune ou vieilli.
- Dans l'éditeur, les visages s'appellent « Visage 1 à 4 ». La teinte de peau reste un choix séparé.
- Le buste habillé est un seul dessin : cou, col et épaules ne sont jamais découpés. Une couleur ne repeint que le tissu.
- **Chaque visage est une tête entière** (31 décembre 2026) : crâne, oreille, joue, mâchoire et traits viennent du même dessin et gardent sa perspective. Avant, les traits étaient posés dans le contour d'une autre tête : c'était la cause des visages de travers. Ne plus jamais mélanger deux têtes.
- Bouc et barbe pleine sont dessinés sur chacun des quatre visages d'homme ; les deux âges portent la même. Cicatrices, cache-œil et implant viennent encore des premiers calques, replacés sur la nouvelle tête.
- **Esthétique validée par Sofiaan le 28 décembre 2026** : `personnages-v2.png`.

## Capitaine penché sur la table (30 décembre 2026)
- Un dessin par capitaine de l'équipage (Kaito, Akane, Genzo, Mori, Suzu, Renji), fait à partir de son buste validé, puis coupé en deux calques : le corps passe derrière la rambarde, le bras devant.
- `src/avatar/crew.ts` porte les six apparences et la place de la tête, de la main et de l'annonce dans chaque dessin.
- **Tout personnage créé dans l'éditeur se penche aussi** (demande de Sofiaan du 30 décembre 2026 : « il y a de la personnalisation, les gens choisissent ce qu'ils veulent »). Douze dessins sans coiffure : homme ou femme, trois tenues, un dessin par sens du bras (seul le bras vers la gauche sert depuis le 31 décembre 2026, voir plus bas). La peau et le tissu prennent les couleurs de l'éditeur ; la tête est celle du buste, avec le visage, les cheveux, la barbe, les marques et les accessoires choisis (`src/avatar/lean.ts`, `tools/avatar-art/leans.py`).
- **Un capitaine assis à gauche est retourné : il regarde la table** (demande de Sofiaan du 31 décembre 2026 : « Faudrait que les personnages à gauche soit dans le sens inverse ! »). C'est vrai au repos, quand il se penche, sur la table 3D, sur la table peinte de secours et dans la vignette « À la table » de l'éditeur. Tout le pirate est retourné : un cache-œil ou une cicatrice ne change jamais de côté entre le repos et le geste.
- Le bras va toujours vers le milieu de la table. Il n'y a plus qu'un sens de dessin, le bras vers la gauche, retourné pour les places de gauche. Mori et Renji gardent leur propre dessin penché ; Kaito, Akane, Genzo et Suzu prennent le dessin commun, habillé à leur image, parce que leur propre dessin tend le bras d'un côté et regarde de l'autre. Leurs dessins d'origine restent dans le dépôt.
- **Aucun personnage au hasard.** Quand on se passe l'appareil, chaque joueur crée le sien avant de s'asseoir ; l'appareil s'en souvient. Le bouton « Au hasard » de l'éditeur reste un choix du joueur.
