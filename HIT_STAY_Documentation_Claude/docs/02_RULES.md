# Règles — HIT, STAY

## Référence et statut
Les règles centrales sont vérifiées dans les explications de l'épisode 13, saison 3 : [transcription anglaise des sous-titres](https://www.subtitlecat.com/subs/1813/The.Devil%27s.Plan.S03E13.en.html). Ce document paraphrase la mécanique ; ce n'est pas un règlement officiel publié. Les conventions numériques ci-dessous complètent les cas non spécifiés. Ne pas remplacer la source par une version web fan-made modifiée.

## Matériel
- Original : cinq joueurs, trente jetons chacun plus les pièces d'épreuves précédentes converties 1:1. Adaptation autonome : 2 à 6, 30 chacun.
- Dé uniforme à huit faces : 5, 6, 7, 8, 9, 10, 11, 12.
- 35 cartes, sans couleur, figure ni joker :

| Valeur | Quantité |
|--:|--:|
| -1 | 7 |
| 1 | 7 |
| 2 | 6 |
| 3 | 5 |
| 4 | 4 |
| 5 | 3 |
| 6 | 2 |
| 7 | 1 |

La somme et le nombre de cartes comptent. Les cartes ne sont jamais remises dans la pioche durant une manche.

## Déroulement
1. Tirer au sort le premier joueur de la partie. Faire tourner cette position d'un joueur non éliminé dans le sens horaire à chaque nouvelle manche.
2. Contribution obligatoire au pot : 1 aux manches 1–10, 2 aux manches 11–20, 3 aux manches 21–30, etc.
3. Le dé donne la limite commune L.
4. Mélanger et distribuer 3 cartes secrètes à chaque joueur encore en lice. À six joueurs, 18 cartes sont distribuées et 17 restent.
5. Chacun choisit une de ses 3 cartes ; révéler les choix simultanément. Deux cartes initiales restent privées pour les adversaires.
6. Première phase de mises à partir du premier joueur : CALL, RAISE, FOLD. Un joueur qui n'a pas de quoi suivre met tout ce qui lui reste et reste en jeu ; les autres continuent à miser (**écart avec l'émission, voir les conventions**). Un abandon perd les jetons déjà engagés. Après une relance, les joueurs concernés égalisent ou abandonnent ; fin de phase quand les engagements actifs sont égaux et tous ont répondu.
7. HIT/STAY à partir du premier joueur actif. HIT tire une carte, visible immédiatement de tous. STAY est définitif pour la manche. Passer aux autres joueurs puis recommencer tant qu'il existe un joueur n'ayant pas choisi STAY et que la pioche n'est pas vide. Une main au-dessus de L reste en jeu : un -1 peut la réduire. Une main exactement à L peut continuer à piocher.
8. Deuxième phase de mises sur le même pot. Un joueur sans jetons n'a rien à faire. S'il reste moins de deux joueurs avec des jetons, passer à la révélation.
9. Révéler les mains privées des joueurs encore actifs. Attribuer le pot selon le classement ci-dessous.
10. Après attribution, éliminer les joueurs à 0 jeton. Réinitialiser le paquet complet à la manche suivante. Dernier joueur non éliminé = vainqueur de la partie.

## Résolution
- Si tous sauf un ont abandonné, le dernier actif gagne immédiatement le pot, même s'il aurait dépassé L. Pas de révélation forcée.
- Sinon, sélectionner les mains de total <= L. Si au moins une est valide, retenir le total maximal.
- En cas d'égalité de total valide, conserver les mains ayant le plus de cartes.
- Si plusieurs restent à égalité, partager entre ces gagnants.
- Si **aucune** main active n'est valide, partager entre tous les joueurs encore actifs, même avec des totaux et nombres de cartes différents.
- Pot indivisible : quotient entier, reste attribué un par un aux gagnants dans l'ordre horaire à partir du premier joueur. Un joueur ayant FOLD ne touche rien.
- Ne pas déclarer éliminé un joueur all-in tant que le pot n'est pas attribué.

## Conventions d'implémentation à distinguer du règlement de l'émission
- CHECK = passer lorsque rien n'est dû ; BET/RAISE augmente au moins d'un jeton. CALL ne retire que la différence à égaliser.
- Contribution de début de manche plafonnée au plus petit solde avant la manche.
- **Pots secondaires, décidés par Sofiaan le 28/12/2026.** Dans l'émission, personne ne mise plus que le joueur actif le plus pauvre : un seul tapis arrêtait les mises pour tous. Ici :
  - un joueur à tapis ne joue que pour ce que chacun a mis jusqu'à sa hauteur (pot principal) ;
  - ce que les autres misent au-dessus forme un pot secondaire, attribué entre eux selon les mêmes règles ; un pot de plus par hauteur de tapis ;
  - une relance ne dépasse pas ce qu'au moins un adversaire actif peut suivre, et la part que personne n'a suivie est rendue ;
  - les jetons d'un FOLD restent dans les pots.
- Avec moins de deux joueurs actifs ayant des jetons, la phase de mises est sautée et l'écran le dit ; un joueur all-in reste actif, peut HIT/STAY et participe à la résolution.
- Les cartes d'un FOLD ne retournent pas dans la pioche. Elles ne sont pas révélées à l'adversaire au-delà des informations déjà publiques.
- Décompte visuel d'hésitation (~8 s) = mise en scène, pas sanction ni action automatique à ce stade. Règle de délai/déconnexion à décider après audit du réseau.
- Si plusieurs joueurs sont éliminés simultanément, les laisser ex æquo ; convention de classement, pas une règle officielle.

Voir [tests](06_ACCEPTANCE_TESTS.md).
