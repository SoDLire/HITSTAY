# HIT, STAY / KUROSHIO : présentation du jeu

Ce document explique le jeu à quelqu'un qui ne le connaît pas, pour qu'il puisse proposer des idées de mise en scène, d'animation et de profondeur. Il s'accompagne de trois captures :

1. `1-mise.jpg` : la table à six, au moment de miser.
2. `2-relance.jpg` : une adversaire relance fort, gros plan manga.
3. `3-victoire.jpg` : l'abattage, le pot part vers la gagnante.

## Le jeu en bref

Un jeu de cartes et de bluff pour 2 à 6 joueurs, dans un navigateur, sur ordinateur et téléphone. Des capitaines pirates japonais, avec un peu de futurisme, jouent de nuit dans la cabine d'un navire. C'est un mélange de blackjack (s'approcher d'une limite) et de poker (miser, relancer, bluffer).

Le dernier capitaine qui a encore des jetons gagne. Les jetons sont fictifs : aucun argent réel, aucun achat.

La mécanique vient de l'épreuve « HIT, STAY » de l'émission *L'Épreuve du diable* (saison 3, épisode 13). L'univers et les dessins sont originaux.

Trois modes : seul contre l'équipage (trois niveaux), en ligne avec un code de salle, ou à plusieurs sur le même appareil.

## Les règles

**Matériel**
- 30 jetons par joueur.
- Un dé à 8 faces, de 5 à 12. Il fixe la **limite** de la manche, la même pour tous.
- 35 cartes :

| Valeur | −1 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| Quantité | 7 | 7 | 6 | 5 | 4 | 3 | 2 | 1 |

**Une manche**
1. **Ante.** Chacun met 1 jeton au pot (2 à partir de la manche 11, 3 à partir de la 21, etc.).
2. **Dé et cartes.** Le dé donne la limite. Chacun reçoit 3 cartes secrètes.
3. **Révéler.** Chacun choisit une de ses cartes. Elles sont montrées à tous en même temps ; les deux autres restent secrètes.
4. **Miser.** À tour de rôle : parole (passer), miser, suivre, relancer ou se coucher.
5. **Piocher.** À tour de rôle : HIT, tirer une carte visible de tous, ou STAY, s'arrêter pour toute la manche. On continue jusqu'à ce que tout le monde ait dit STAY, ou que la pioche soit vide.
6. **Remiser.** Second tour de mises, sur le même pot.
7. **Abattage.** On montre les mains et le pot est attribué.

**Qui gagne le pot**
- Le total le plus haut **sans dépasser la limite**.
- À total égal, celui qui a **le plus de cartes**.
- Si l'égalité persiste, le pot est partagé.
- Si toutes les mains dépassent, le pot est partagé entre tous ceux qui sont restés.
- Si tous les autres se couchent, le dernier gagne sans montrer sa main, même s'il dépassait.

**Ce qui fait la tension**
- Dépasser la limite n'élimine pas : une carte −1 peut ramener dans la course, et on peut bluffer.
- Une carte par joueur est visible, ainsi que toutes les cartes piochées : on lit le jeu des autres.
- Un joueur sans jeton à la fin d'une manche est éliminé.

**Quand quelqu'un n'a plus de jetons**
- Il reste dans la manche, mais ne joue que pour sa part : le **pot principal**.
- Les autres continuent à miser entre eux, dans un **pot secondaire**. Chaque pot peut avoir un gagnant différent.
- On ne peut pas miser plus que ce qu'un adversaire peut suivre. La part que personne n'a suivie est rendue.
- S'il reste moins de deux joueurs avec des jetons, il n'y a plus de mises : on pioche, puis on montre les mains.

C'est un choix du projet. Dans l'émission, un seul joueur à sec bloquait les mises de toute la table, et on ne pouvait plus mettre la pression.

## Ce qui existe déjà à l'écran

- **Style :** manga à l'encre, aplats de 2 ou 3 tons, bleu nuit, ivoire, rouge vermillon, laiton, touches turquoise.
- **Vue :** celle du croupier, face à une table en arc de cercle. Les places sont fixes et identiques pour tous ; le joueur voit aussi son propre personnage. En bas : sa main et ses actions.
- **Personnages :** bustes 2D en calques (visage, cheveux, tenue, chapeau, cicatrices, accessoires), personnalisables. Homme ou femme, 4 visages chacun, jeune ou vieilli.
- **Décor :** cabine découpée en plans. Mer, nuages, lune et pluie animés derrière les vitres, lanternes qui se balancent, poussière, léger décalage des plans avec la souris.
- **Météo :** elle monte avec le pot ; éclair et tonnerre quand quelqu'un mise tout.
- **Pots :** le total s'affiche en grand, avec le détail dessous quand il y en a plusieurs (« Pots 76 + 12 »).
- **Objets :** dé qui roule en volume, cartes distribuées en arc puis retournées, jetons qui volent, pile qui grandit.
- **Caméra :** elle se penche vers le joueur actif et s'approche du gagnant.
- **Gros plans :** bandeau manga à la relance, à l'hésitation, à la victoire et à l'élimination.

## Ce qu'il ne faut pas casser

- Le style des personnages est **validé** : pas de redessin, pas de rendu 3D réaliste.
- Pas de néon partout, pas de casino doré, pas de personnages en formes géométriques.
- Au plus 6 joueurs, places fixes. Chiffres et cartes toujours lisibles, action en cours jamais cachée.
- Au plus 3 animations simples par personnage.
- Un bouton « Effets » coupe tous les mouvements.
- Les cartes secrètes des adversaires ne sont jamais envoyées à l'appareil du joueur : aucune animation ne doit les laisser deviner.
- Le jeu doit rester fluide sur téléphone.

**Technique :** Next.js 15, React 19, TypeScript. Animations en CSS et Web Animations, mer en WebGL2, dé en canvas 2D. Aucun moteur de jeu installé.

## 2D, 2,5D ou 3D ?

La 2D a été choisie jusqu'ici, mais la question est rouverte.

| Piste | Ce que ça donne | Risque |
|---|---|---|
| **2D enrichie** (actuel) | Le style reste intact | Profondeur limitée |
| **2,5D** | Table, cartes, jetons et décor dans un vrai espace avec caméra et ombres ; personnages dessinés, posés comme des silhouettes | Accorder la lumière des objets et le trait des dessins |
| **3D complète** | Caméra libre | Tous les personnages à refaire, style validé perdu, plus lourd sur téléphone |

Avis de Claude, à discuter : la **2,5D** est la meilleure piste. Elle garde les dessins et donne du poids aux objets. Les personnages sont dessinés de face, donc la caméra peut avancer, se pencher et tourner un peu, mais pas faire le tour de la table.

## Questions pour ChatGPT

Regarde les trois captures, puis réponds en restant dans les contraintes ci-dessus :

1. Qu'est-ce qui paraît encore plat, vide ou trop « page web » ? Classe tes remarques par effet sur le joueur.
2. Comment mettre en scène chaque moment fort : donne, révélation, relance, tapis, pioche risquée, abattage, élimination ? Donne pour chacun la durée, le mouvement de caméra, la lumière et le son.
3. Comment rendre la zone du bas (main et boutons) plus proche d'un jeu et moins d'un formulaire ?
4. Tapis et pots secondaires : comment montrer d'un coup d'œil qui joue pour quel pot, et en faire un grand moment ?
5. 2,5D : quels éléments passer en volume en premier, et comment garder l'aspect encre et aplats ?
6. Pour chaque idée, indique l'effort (petit, moyen, gros) et ce qu'il faut dessiner en plus.

Termine par les **cinq idées** à faire en premier, dans l'ordre.
