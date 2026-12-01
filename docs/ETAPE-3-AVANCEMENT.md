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
