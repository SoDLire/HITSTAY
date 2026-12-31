# Tests d'acceptation

Status initial : aucun de ces tests n'a été exécuté sur le dépôt par Dot. Claude doit consigner résultat, commande/étapes et preuve.

## Règles — exemples déterministes
| ID | Limite | Mains des joueurs actifs | Attendu |
|---|---:|---|---|
| R01 | 8 | A: 4, 5, -1 ; B: 3, 2, 2 | A |
| R02 | 8 | A: 4, 4, 1 ; B: 3, 2, 1 | B |
| R03 | 8 | A: 4, 3, 1 ; B: 3, 3, 1, 1 | B, quatre cartes |
| R04 | 8 | A: 4, 3, 1 ; B: 5, 2, 1 | Partage |
| R05 | 12 | A: 6, 5, 2 ; B: 6, 5, 3 ; C: 7, 5, 3 | Pot 30 : 10 chacun |
| R06 | 8 | A: 4, 4, 1 ; pioche -1 | A revient à 8 |
| R07 | 8 | A: 4, 3, 1 ; B: 5, 2, 1, -1, 1 ; C: 6, 5, 2 | B, seul meilleur nombre de cartes |
| R08 | 8 | A: 4, 3, 1 ; B: 5, 2, 1 ; C a FOLD | Pot 11 : 6 au premier gagnant dans l'ordre, 5 à l'autre |

## Moteur et multijoueur
- [ ] 35 cartes exactes, 18 distribuées et 17 restantes à six au départ.
- [ ] Limite 5–12 inclusive. Choix de 1 carte révélé simultanément.
- [ ] Deux phases de mises distinctes, même pot. Contribution de 1 aux manches 1–10, 2 à 11–20.
- [ ] Relance/call/fold/check valides. Une relance rouvre l'action des joueurs concernés.
- [ ] Tapis : jamais de solde négatif, pots secondaires exacts, part non suivie rendue (règle du 28/12/2026).
- [ ] Un seul actif après FOLD gagne sans révélation.
- [ ] HIT à tour de rôle ; STAY irréversible ; pioche vide termine la phase.
- [ ] All-in non éliminé avant résolution. Si l'all-in gagne, ses jetons reviennent.
- [ ] Répartition des jetons et reste selon l'ordre ; total conservé.
- [ ] Rotation après élimination ; fin correcte à 1 joueur restant.
- [ ] Actions hors tour ou hors phase rejetées ; requête en double ne crée pas de jetons.
- [ ] Confidentialité dans payloads, navigateur et logs locaux ; un client ne reçoit pas les cartes secrètes adverses.
- [ ] Partie complète avec 2, 3, 4, 5 et 6 joueurs ; tests réels multiclients avant d'annoncer le mode réseau prêt.

## Avatar et DA
- [ ] Deux bases homme/femme illustrées, validées par Sofiaan.
- [ ] Deux coiffures, deux teintes, deux tenues, deux cicatrices optionnelles et un accessoire par base, selon compatibilité documentée.
- [ ] Les combinaisons utilisent de vrais fichiers RGBA distincts sans régénération.
- [ ] Pas de cheveux invisibles, trous, col décollé ou visage dupliqué.
- [ ] Même avatar en éditeur et au siège (plus de gros plan à la table), après reconnexion ou changement de siège.
- [ ] Six avatars à l'écran maximum, joueur local compris ; cartes et pseudos lisibles.
- [ ] Table en vue croupier, pas de septième avatar ; main privée locale distincte.
- [x] Caméra verrouillée (décision du 30 décembre 2026, remplace le gros plan d'hésitation) : de la mise à la victoire, chacun garde sa place ; seul le capitaine qui agit s'avance, puis reprend sa taille.
- [x] Un personnage créé dans l'éditeur se penche avec le bras, sa coiffure et ses accessoires, à toutes les places (six personnages, deux ordres de places, 1920×1080, 30 décembre 2026).
- [x] En passant l'appareil, chaque joueur crée son personnage ; aucun n'est tiré au hasard (30 décembre 2026).
- [ ] Les 16 visages respectent une seule perspective, avec barbes, cicatrices, cache-œil, implant et chapeaux (regardés sur planches le 31 décembre 2026, à valider par Sofiaan).
- [x] Quand un capitaine se penche et revient, on ne voit pas deux têtes (quatre capitaines image par image, 1440×810 et 390×844, Chrome, 31 décembre 2026).
- [ ] La même chose dans une partie en ligne à plusieurs.
- [ ] Le rendu ressemble à l'image de référence du 30 décembre 2026 (à valider par Sofiaan).
- [ ] Les vraies illustrations ne sont pas remplacées par une maquette géométrique.

## Menu d'accueil (30 décembre 2026, navigateurs simulés)
- [x] Dix formats de 320×568 à 1920×1080, en français et en anglais : aucun recouvrement, aucun texte des modes coupé, cibles d'au moins 44 px. Un nom très long est raccourci par « … ».
- [x] Clavier (flèches, début, fin, Entrée, Espace, Échap), souris et doigt ; touches laissées aux règles et aux réglages ouverts ; focus rendu au bouton d'origine.
- [x] Effets coupés, ou animations réduites dans le système : aucune animation en cours dans le menu.
- [x] Du menu à la personnalisation et retour : le pirate et la cabine restent au même pixel et sous le même angle (onze formats de 320×568 à 1920×1080, français et anglais, 31 décembre 2026).
- [x] Éditeur, solo, local, salles et table en 320×568, 390×844 et 844×390, dans les deux langues : la barre du haut tient, sans débordement.
- [ ] Vrai téléphone, vrai Safari, Firefox, lecteur d'écran.
- [ ] Rendu validé par Sofiaan.

## Rapport de validation
Pour chaque test : PASS/FAIL/NON TESTÉ, environnement, commande ou scénario reproductible, preuve (capture/log court sans secret), commit et défaut observé. Une capture de maquette ne prouve ni le fonctionnement réseau ni la modularité.
