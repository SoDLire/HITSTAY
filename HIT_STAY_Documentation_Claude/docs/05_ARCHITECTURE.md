# Architecture et reprise du dépôt

Le dépôt GitHub n'a pas été inspecté lors de la rédaction. Aucune stack, URL, branche, fonctionnalité ni commit ne doit être présumé.

## Audit initial
- Identifier le dépôt et la branche ; lire README/AGENTS.md/CLAUDE.md existants.
- Examiner git status, historique, manifeste de dépendances, scripts de lancement, tests, structure des dossiers, assets et licences. Ne pas supprimer les modifications locales.
- Démarrer en local si autorisé, tester les fonctionnalités et documenter les preuves.
- Distinguer moteur de règles, interface, état réseau, avatar, assets, simulations et simples maquettes.
- Consigner l'état réel dans 07_PROJECT_LOG.md avant tout changement important.

## Architecture cible (conceptuelle)
- Moteur de règles pur : état, actions autorisées, transition, calcul des gagnants. Testable sans UI.
- Machine d'états : LOBBY -> ANTE -> LIMIT -> DEAL -> REVEAL_ONE -> BET_1 -> HIT_STAY -> BET_2 -> SHOWDOWN/UNCONTESTED -> PAYOUT -> ELIMINATION -> NEXT_ROUND/GAME_OVER.
- Modèle de partie autoritaire : ordre, RNG contrôlé (source robuste en jeu, déterministe injectable en tests), paquet, pot, soldes, engagements, joueurs actifs, états STAY/FOLD, projection publique distincte de l'état privé.
- UI : rendu de la projection publique + la main privée locale. Les animations écoutent les événements mais ne décident pas des transitions.
- Character System : configuration d'avatar sérialisable (IDs d'assets/couleurs/version), manifeste des calques, composant réutilisable éditeur/table/gros plan.
- En multijoueur, serveur autoritaire : un client reçoit les seules données auxquelles il a droit. Ne jamais embarquer l'intégralité du paquet ou les cartes privées adverses dans un payload, les journaux côté client ou le DOM.

## Invariants
- Total des jetons en jeu et dans le pot constant ; soldes non négatifs.
- Chaque carte compte exactement une fois entre pioche, mains et défausse.
- Transitions et actions validées côté moteur/serveur ; rejeter une action obsolète, répétée, hors phase ou hors tour.
- Calcul du pot unique, redistribution et élimination une seule fois.
- Identité/avatar validés côté serveur ; assets autorisés ; prévoir une stratégie de reconnexion (à préciser après audit).
- Aucun service financier ni monnaie réelle.

## Méthode de livraison
Réutiliser l'existant là où il fonctionne. Les noms de fichiers et outils ci-dessus ne sont pas imposés. Introduire les tests avant correction d'un bug, préférer des commits ciblés. Ne déployer ni rendre public sans demande. Aucun secret en Git. Préserver les assets artistiques source et séparer les éléments provisoires.
