# Étape 2 — Bilan : système visuel, navigation et accueil

_1er décembre 2026_

## Ce qui est fait et vérifié

| Élément | État |
|---|---|
| Projet React + TypeScript + Vite, installable comme application (PWA) | Fait. Le build de production fonctionne. |
| Système visuel (couleurs, polices, espacements, arrondis, animations) | Fait, fidèle aux maquettes validées (`src/styles/tokens.css`). |
| Polices intégrées à l'app (Cormorant Garamond, DM Sans, IBM Plex Sans Arabic) | Fait. Aucune requête vers Google : plus privé, et disponible hors connexion. |
| Composants réutilisables | Fait : cartes, boutons, bouton-icône, barre et anneau de progression, puces, étiquettes de source, cases à cocher, emplacements réservés, motif géométrique, jeu d'icônes fines. |
| Navigation iPhone : 5 onglets | Fait : Accueil, Coran, Dhikr & douas, Rubriques, Mon espace. |
| Navigation iPad : rail vertical | Fait (de 768 à 1199 px de large). |
| Navigation ordinateur : menu latéral groupé | Fait (à partir de 1200 px). |
| Page Rubriques avec recherche | Fait. La recherche ignore les accents. |
| Accueil | Fait : date grégorienne et hégirienne réelles, salutation avec prénom, prochaine prière et suivi, Inspiration du jour (glisser sur iPhone, onglets sur grand écran), 3 noms d'Allah, défis (2 premiers + « Voir tous »), Ma semaine, accès rapides (iPhone), Reprendre (iPad et ordinateur). |
| Français, anglais, arabe avec lecture de droite à gauche | Fait. Sélecteur dans Paramètres. |
| Accessibilité de base | Lien « Aller au contenu », zones tactiles d'au moins 44 px, contrastes suffisants, libellés pour les lecteurs d'écran, animations coupées si l'appareil le demande. |
| Tests automatiques | 19 tests réussis. |
| Captures iPhone, iPad, ordinateur (français et arabe) | Faites et vérifiées. |

## Règles de fiabilité respectées

- Aucun contenu religieux n'est affiché. Le verset et le rappel du jour sont des **emplacements réservés**, annoncés comme tels.
- Les horaires de prière, défis et objectifs sont des **données d'exemple**, signalées à l'écran.

## Ce qui n'est pas encore fait (prévu à l'étape 3)

- **Sauvegarde :** cocher une prière ou un objectif fonctionne, mais rien n'est encore enregistré (retour à zéro au rechargement).
- Calcul réel des horaires de prière, choix de la ville et de la méthode de calcul.
- Comptes, synchronisation et règles de confidentialité (Supabase).
- Le prénom et la langue sont pour l'instant mémorisés sur l'appareil uniquement.
- Les rubriques (Coran, invocations, défis…) affichent une page d'attente honnête.
- Mode sombre, personnalisation des accès rapides, notifications.
- Mise en ligne : l'app n'est pas encore hébergée (voir les décisions en attente).

## Points de vigilance

- Les traductions de l'interface en arabe ont été rédigées par Claude. Il s'agit de textes d'interface, pas de textes religieux, mais une relecture par un arabophone est conseillée.
- Les dernières alertes de sécurité `npm audit` ne concernent que les outils de test (non livrés dans l'app). Les dépendances livrées n'ont aucune faille connue.
