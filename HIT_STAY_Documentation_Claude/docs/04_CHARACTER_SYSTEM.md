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
0 à 3 animations simples : respiration facultative, réaction positive, réaction négative. Changement d'expression et zoom acceptables. L'avatar doit conserver sa configuration. Le cadrage manga intervient à la place du rig complexe.

## Ne pas faire
Dessiner des visages géométriques en SVG pour remplacer des assets manquants ; générer des six héros figés ; reprendre le style d'une franchise ; intégrer des calques supposés compatibles sans test.
