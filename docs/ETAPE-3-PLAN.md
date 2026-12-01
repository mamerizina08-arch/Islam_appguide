# Étape 3 — Plan : fonctionnalités et sauvegarde

_Proposition du 1er décembre 2026, à valider avant de commencer._

## Principe général

1. **D'abord sans compte.** Toutes les fonctionnalités sont construites avec une sauvegarde **sur l'appareil** (base de données locale IndexedDB, via la bibliothèque Dexie, licence Apache 2.0). Aucun service externe, aucune donnée ne quitte l'appareil.
2. **Ensuite, les comptes et la synchronisation** (Supabase), dans une sous-étape à part, expliquée pas à pas et confirmée avant chaque action.
3. **Aucun contenu religieux** n'est ajouté à l'étape 3. Ce qui en dépend (textes des formules de dhikr, Coran, 99 noms, invocations, événements du calendrier) arrive à l'étape 4.

## Ce qui sera réalisé

### 3.1 Fondations des données
- Base de données locale structurée, pensée dès le départ pour la synchronisation (identifiant unique, date de modification, suppression « douce » pour chaque élément).
- **Sauvegarde manuelle :** exporter toutes ses données dans un fichier, et les réimporter.
- « Supprimer toutes mes données de cet appareil », avec confirmation.

### 3.2 Prières et Qibla
- Calcul réel des horaires sur l'appareil, avec la bibliothèque **adhan** (licence MIT). Aucune donnée envoyée.
- Réglages : lieu, méthode de calcul (Ligue islamique mondiale, Umm al-Qura, ISNA, Égypte, Karachi… ou angles personnalisés), calcul de l'Asr (avis majoritaire ou avis hanafite, présentés comme des avis reconnus), règle pour les hautes latitudes, ajustement manuel minute par minute.
- Accueil : prochaine prière et compte à rebours réels.
- Suivi des prières enregistré jour par jour (effectuée / non cochée), sans message culpabilisant.
- Page Qibla : direction calculée. La boussole n'est utilisée que si l'appareil le permet et que tu l'autorises, avec un avertissement sur sa précision.

### 3.3 Mes défis
- Création, modification, suppression, pause, reprise, abandon.
- Champs : titre, description, date de lancement, date de fin, durée, fréquence (chaque jour, X fois par semaine, chaque semaine), objectif, rappel souhaité, progression, statut.
- Statuts : À venir, En cours, Terminé, En pause, Abandonné. Un défi programmé n'apparaît dans « En cours » qu'à sa date de lancement.
- Fiche détaillée avec un suivi en un geste (« fait aujourd'hui »).
- Ton encourageant, aucune sanction.

### 3.4 Objectifs de la semaine
- Ajouter, cocher, modifier, supprimer.
- Nouvelle liste chaque semaine. Les semaines passées restent consultables dans l'historique.
- Possibilité de reporter un objectif non accompli à la semaine suivante, seulement si tu le choisis.
- La semaine commence le lundi par défaut, modifiable dans les paramètres.

### 3.5 Compteurs de dhikr
- Compteur élégant : toucher pour compter, retour haptique quand l'appareil le permet, remise à zéro, objectif facultatif.
- Compteurs personnels créés librement.
- Historique quotidien et statistiques de la semaine.
- Les formules prédéfinies (texte arabe, translittération, traduction, source) seront ajoutées à l'étape 4, depuis des sources vérifiées.

### 3.6 Mon espace (privé)
- Journal spirituel libre, gratitudes, intentions, notes, douas personnelles.
- Écriture libre, sans modèle imposé. Recherche dans ses écrits.
- Les douas personnelles sont stockées à part et toujours marquées « Personnel » : elles ne seront jamais mélangées aux invocations des sources.
- Les emplacements Favoris, Versets et Histoires sauvegardés sont préparés. Ils se rempliront à l'étape 4.

### 3.7 Calendrier et Ramadan
- Calendrier mensuel hégirien et grégorien, avec ajustement de ±2 jours (selon l'observation locale).
- Les événements religieux, qui doivent être sourcés, viendront à l'étape 4.
- Espace Ramadan activable : suivi du jeûne, objectifs de lecture, prières nocturnes, objectifs personnels, suivi des dix dernières nuits. Les adhkar et invocations viendront à l'étape 4.

### 3.8 Bilan de la semaine
- Calculé uniquement à partir de tes propres données : prières suivies, défis, objectifs accomplis, séances de dhikr, écrits.
- Formulations bienveillantes, sans jugement ni comparaison.

### 3.9 Paramètres
- Langue, prénom, début de semaine, ajustement hégirien, réglages des prières, accès rapides personnalisables, sauvegarde et suppression des données.

### 3.10 Comptes et synchronisation (Supabase) — sous-étape avec ta confirmation
Avant de commencer, je t'expliquerai chaque action, puis j'attendrai ton accord :
1. Création d'un compte Supabase (gratuit), par toi.
2. Création d'un projet, avec le choix d'une région de serveurs en Europe.
3. Création des tables et des **règles de sécurité (RLS)** : chaque ligne appartient à un utilisateur, et la base refuse techniquement toute lecture des données d'un autre.
4. Connexion de l'app : seule la clé « publique » du projet va dans l'app. Elle ne donne accès à rien sans connexion, grâce aux règles RLS. La clé secrète n'entre jamais dans l'app ni dans le dépôt.
5. Écran de connexion, synchronisation automatique au retour de la connexion, gestion des conflits (la modification la plus récente l'emporte, élément par élément).
6. **Tests de confidentialité** automatiques avec deux utilisateurs de test : l'un ne doit rien pouvoir lire ni modifier chez l'autre.

### 3.11 Notifications — préparation seulement
- Écran de réglage de chaque notification (prières, adhkar, Coran, défis, objectifs, challenge des noms, rappels personnels) et enregistrement des préférences.
- **Limite honnête :** sur iPhone, une PWA ne peut recevoir des notifications que si elle est mise en ligne et ajoutée à l'écran d'accueil, et grâce à un serveur qui les envoie. La mise en ligne étant reportée, l'envoi réel des notifications sera fait et testé plus tard. Je n'affirmerai pas qu'elles fonctionnent avant de l'avoir vérifié sur ton iPhone.

## Vérifications
- Tests automatiques pour chaque fonctionnalité (statuts des défis selon les dates, renouvellement des semaines, compteurs, horaires de prière comparés à des valeurs de référence calculées par la bibliothèque).
- Test de l'export, puis de l'import.
- Captures iPhone, iPad et ordinateur, en français et en arabe.
- À la fin, un bilan honnête de ce qui marche et de ce qui reste à faire.

## Ordre de réalisation
3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.9 → 3.7 → 3.8 → 3.11 → 3.10.
Je te présenterai un point d'avancement après les prières (3.2), après Mon espace (3.6), puis avant de commencer Supabase (3.10).

## Décisions à valider
Voir le message accompagnant ce document.
