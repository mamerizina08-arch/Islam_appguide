# Étape 3 — Avancement

## 3.1 Fondations des données — terminé

### Ce qui fonctionne (vérifié)
- **Base de données sur l'appareil** (IndexedDB via Dexie). Aucune donnée ne quitte l'appareil.
- Chaque élément enregistré porte une date de création, une date de modification et, en cas de suppression, une date de suppression. C'est ce qui permettra la synchronisation plus tard.
- Le prénom est maintenant enregistré dans cette base. L'ancien emplacement de l'étape 2 est migré automatiquement, une seule fois.
- **Export :** fichier `zina-sauvegarde-AAAA-MM-JJ.json`, avec une empreinte de contrôle (SHA-256) qui permet de détecter un fichier abîmé ou modifié.
- **Import :**
  - le fichier est entièrement vérifié avant toute modification ;
  - un résumé de son contenu est affiché ;
  - deux modes : *Fusionner* (recommandé, la version la plus récente de chaque élément l'emporte) ou *Remplacer* ;
  - l'import est **tout ou rien** : en cas de panne au milieu, rien n'est modifié ;
  - **la dernière importation peut être annulée.**
- Messages d'erreur clairs (fichier illisible, pas une sauvegarde Zina, version plus récente, fichier abîmé), qui précisent toujours que rien n'a été modifié.
- **Supprimer toutes mes données :** confirmation explicite obligatoire (case « Je comprends » à cocher).
- **Conservation durable :** affiche si le navigateur protège les données contre l'effacement automatique, et permet de le demander, uniquement sur action de l'utilisatrice.
- Fenêtres de confirmation accessibles (clavier, touche Échap, lecteur d'écran).

### Tests
- 40 tests automatiques réussis, stables sur plusieurs lancements, dont :
  - export → suppression → import : données strictement identiques ;
  - fusion (version la plus récente conservée) et remplacement ;
  - annulation d'un import ;
  - panne simulée en cours d'import : aucune modification ;
  - fichiers refusés (non JSON, autre format, version future, enregistrements invalides, doublons, empreinte incorrecte) ;
  - saisie rapide du prénom sans perte de lettres.
- Vérification dans un vrai navigateur (Chromium) : prénom conservé après rechargement, export d'un vrai fichier, suppression, import, puis rechargement.

### Défauts trouvés et corrigés pendant les vérifications
- Une lettre pouvait se perdre lors d'une saisie très rapide du prénom (correction intermédiaire). Corrigé et couvert par un test.
- Après « Supprimer toutes mes données », le champ Prénom pouvait garder l'ancien texte. Corrigé.
- Typographie française : espace insécable devant « ? », « ! », « : » et « ; ».

### Limites connues
- Sur iPhone, le fichier exporté passe par la fenêtre de téléchargement de Safari (« Enregistrer dans Fichiers »). À vérifier sur ton appareil quand l'app sera installable.
- Les données de l'étape 2 encore affichées sur l'accueil (horaires, défis, objectifs) restent des exemples jusqu'aux parties 3.2 à 3.4.

## Mode sombre — terminé

### Ce qui fonctionne (vérifié)
- Paramètres › Apparence : **Automatique** (par défaut, suit le réglage de l'appareil), **Clair**, **Sombre**.
- Palette sombre de bruns chauds (jamais de noir pur), avec les mêmes touches de rose et de doré. Tous les textes gardent un contraste d'au moins 4,5:1.
- Le thème choisi s'applique dès l'ouverture, sans flash de l'autre thème. La couleur de la barre du navigateur suit le thème.
- Les commandes natives (cases à cocher, champs, barres de défilement) passent aussi en sombre.
- Le choix est propre à chaque appareil, comme la langue.

### Tests
- 44 tests automatiques réussis. Ils vérifient en particulier que chaque couleur du thème clair a son équivalent sombre, et que les modes « Automatique » et « Sombre » utilisent exactement la même palette.
- Captures en sombre : accueil (iPhone, iPad, ordinateur), Rubriques, Paramètres, accueil en arabe.

## 3.2 Prières et Qibla — terminé

### Ce qui fonctionne (vérifié)
- **Horaires réels**, calculés sur l'appareil par la bibliothèque adhan (MIT). Aucune donnée envoyée.
- Les horaires sont calculés **dans le fuseau horaire de la ville**. Vérifié avec un appareil réglé sur New York et la ville de Paris : ce sont bien les horaires de Paris qui s'affichent.
- **Recherche de ville hors connexion** : 70 147 villes de plus de 5 000 habitants (GeoNames, CC BY 4.0, mention affichée dans l'app). La recherche reconnaît les noms français et arabes (« Londres », « Le Caire », « القاهرة »), sans tenir compte des accents ni des majuscules. Vérifié Internet coupé.
- **GPS facultatif** : uniquement sur appui du bouton, position arrondie à environ 1 km, utilisée sur l'appareil seulement. Vérifié : aucune requête ne part vers l'extérieur.
- **Réglages** : 12 méthodes de calcul et des angles personnalisés (les angles affichés sont lus dans la bibliothèque elle-même), calcul de l'Asr (avis majoritaire ou avis hanafite), règle des hautes latitudes, ajustements de −30 à +30 minutes par prière.
- **Accueil** : prochaine prière et compte à rebours réels (après l'Isha : le Fajr du lendemain), invitation à choisir sa ville si aucune n'est choisie.
- **Suivi des prières** enregistré jour par jour, avec deux états seulement (effectuée / non cochée).
- **Page Prières et Qibla** : horaires du jour avec le lever du soleil (affiché à titre indicatif, il ne se coche pas), suivi, direction de la Qibla en degrés, boussole facultative (sur demande, présentée comme un repère).
- Les réglages des prières sont inclus dans l'export et vérifiés à l'import.
- Fonctionne en français, en anglais et en arabe, en clair et en sombre.

### Tests
- 72 tests automatiques réussis, dont :
  - horaires de Paris identiques aux valeurs de référence de la bibliothèque ;
  - mêmes horaires quel que soit le fuseau de l'appareil (New York, Tokyo, Auckland, UTC) ;
  - avis hanafite, ajustements, angles personnalisés, prochaine prière, date selon le fuseau ;
  - recherche de ville (accents, noms français et arabes), ville la plus proche ;
  - suivi enregistré, validation des réglages dans les sauvegardes ;
  - GPS demandé seulement sur appui, refus expliqué, aucune coordonnée envoyée.
- Vérification dans un vrai navigateur : liste des villes disponible hors connexion, recherche et choix Internet coupé, horaires corrects, aucune requête extérieure.

### Défauts trouvés et corrigés pendant les vérifications
- La liste des villes n'était pas conservée pour le mode hors connexion. Elle l'est maintenant (environ 2 Mo compressés, téléchargés avec l'app).
- La liste des résultats avait le même nom que le champ de recherche pour les lecteurs d'écran. Corrigé.
- La page Prières affichait la date de l'appareil au lieu de celle de la ville. Corrigé.

### Limites connues
- **Boussole** : elle n'a pas pu être testée ici, faute de capteurs. Elle devra être vérifiée sur ton iPhone. Sur iPhone, Safari demandera l'autorisation d'accéder aux capteurs de mouvement.
- **GPS** : testé ici de façon simulée. À vérifier sur ton appareil.
- Les horaires dépendent de la méthode choisie. Ils peuvent différer de quelques minutes de ceux de ta mosquée : les ajustements manuels sont là pour ça.
- La date hégirienne de l'accueil suit encore le fuseau de l'appareil. L'ajustement hégirien viendra avec les paramètres (3.9).

## 3.3 à 3.9 et 3.11 — terminés (travail autonome)

| Partie | Ce qui fonctionne (vérifié) |
|---|---|
| **3.3 Mes défis** | Création, modification, pause, reprise, mise de côté, suppression ; statuts calculés automatiquement (un défi programmé passe « En cours » à sa date de lancement) ; fréquence quotidienne, hebdomadaire ou libre ; objectif saisi ou calculé ; « Fait aujourd'hui » en un geste, saisie d'un jour précédent, historique ; aucun jour manqué signalé ; accueil branché sur les vrais défis (2 premiers + « Voir tous »). |
| **3.4 Objectifs de la semaine** | Ajout, coche, modification, suppression ; nouvelle liste chaque semaine ; historique des semaines passées ; report d'un objectif uniquement sur choix ; premier jour de la semaine réglable (lundi par défaut). |
| **3.5 Compteurs de dhikr** | Compteurs personnels avec objectif facultatif ; comptage instantané au toucher (15 touchers rapides comptés et conservés après rechargement) ; −1, remise à zéro avec confirmation ; 7 derniers jours et statistiques. Les formules rapportées viendront à l'étape 4. |
| **3.6 Mon espace** | Journal, gratitudes, intentions, notes, douas personnelles ; écriture libre avec enregistrement automatique (y compris en quittant la page) ; recherche, filtres ; douas personnelles toujours marquées « Personnel ». |
| **3.7 Calendrier et Ramadan** | Mois grégorien avec jours hégiriens (Umm al-Qura, ajustement ±2 jours) ; espace Ramadan activable : jeûne, prière nocturne, lecture, objectif de lecture (pages ou juz), objectifs personnels, dix dernières nuits ; jours futurs non cochables. Événements religieux et adhkar : étape 4. |
| **3.8 Bilan** | Prières cochées, dhikr, avancées dans les défis, objectifs, écrits, Ramadan ; navigation entre semaines ; aucune comparaison, aucun pourcentage. |
| **3.9 Paramètres** | Langue, apparence, prénom, premier jour de la semaine, ajustement hégirien, accès rapides (8 au maximum), réglages des prières, rappels, données. |
| **3.11 Rappels** | Chaque rappel réglable séparément (prières avec délai et choix des prières, adhkar matin et soir, Coran, défis, objectifs, challenge des noms, rappels personnels) ; suggestions non imposées ; message honnête : rien n'est envoyé avant la mise en ligne et ton autorisation. |

### Vérifications
- **122 tests automatiques réussis.**
- **Parcours complet dans un vrai navigateur** : ville, défis, objectifs, compteur, écrits, Ramadan, bilan, rappels, puis export et import sur un appareil vierge (11 éléments retrouvés), sans aucune erreur JavaScript.
- Toutes les nouvelles données sont incluses dans l'export et vérifiées à l'import.

### Défauts trouvés et corrigés pendant les vérifications
- Une case cochée se décochait une fraction de seconde avant de se recocher (le temps de l'enregistrement). Toutes les cases, interrupteurs et boutons à cocher réagissent maintenant immédiatement.
- Le choix « X minutes avant » d'un rappel de prière n'était pas enregistré : la valeur était lue trop tard. Corrigé.
- Les chiffres de la police des titres (style ancien) rendaient « 15 » peu lisible. Toute l'app utilise maintenant des chiffres modernes.
- Accord du pluriel (« sur 1 jour »), formulations genrées remplacées par des formulations neutres (français et arabe).
- La carte « 3 noms d'Allah » affichait une progression d'exemple. Elle est maintenant présentée honnêtement comme « à venir (étape 4) ». Plus aucune donnée d'exemple dans l'app.

### Solutions provisoires
- Les rappels sont enregistrés mais pas envoyés (attente de la mise en ligne).
- Formules de dhikr, événements du calendrier, adhkar du Ramadan, favoris, challenge des noms : emplacements prêts, contenus à l'étape 4.

## Reste de l'étape 3
- **3.10 Comptes et synchronisation (Supabase)** : en attente de ton accord. Voir `docs/ETAPE-3-10-SUPABASE-PLAN.md`.

## 3.10 Comptes et synchronisation — prêt côté Zina, en attente des étapes Supabase

### Ce qui est prêt et vérifié
- **Scripts Supabase** (`supabase/`) : table unique protégée par RLS (activée et imposée), aucun accès anonyme, envoi groupé où la version la plus récente l'emporte, date serveur non falsifiable.
- **Test de confidentialité en 14 points**, à exécuter dans Supabase. Vérifié sur un PostgreSQL local qui imite Supabase : 14/14 sur la version correcte. Toutes les **failles réelles** introduites volontairement sont détectées (lecture, modification, suppression ou écriture ouvertes, RLS désactivée, accès anonyme, table oubliée).
- **Écran Compte et synchronisation** : adresse et clé publique saisies par toi et gardées sur l'appareil ; **clé secrète refusée automatiquement** ; connexion et déconnexion ; vérification automatique par Zina (visiteur non connecté bloqué, aucune donnée d'un autre compte visible : une coupure réseau n'est jamais prise pour un succès) ; synchronisation **impossible à activer** tant que le test Supabase et la vérification de Zina ne sont pas réussis.
- **Synchronisation** : envoi des changements, récupération page par page, la version la plus récente l'emporte, suppressions propagées, chaque donnée reçue vérifiée comme un import ; arrêt automatique si une donnée d'un autre compte devenait visible ou si l'appareil appartient à un autre compte ; suppression de tes données du serveur sur demande.
- La bibliothèque Supabase n'est chargée que si tu ouvres l'écran Compte ou si un projet est configuré.
- **139 tests automatiques réussis.**

### Ce qui n'est pas encore vérifié
- La synchronisation avec ton vrai projet (après les étapes A à F).
