# Ta version personnelle de Zina sur iPhone

_Guide mis à jour le 2 décembre 2026, d'après la documentation officielle de Cloudflare. Option choisie : **protection par mot de passe, sans carte bancaire**._

## Ce qui est prêt de mon côté

- **La branche `zina-perso`** est sur GitHub. Elle contient la version de Zina que Cloudflare publiera. Je n'y envoie que des versions testées.
- **La protection par mot de passe** (fichiers `functions/_middleware.js` et `server/auth.js`) :
  - **Fermée par défaut** : tant que le mot de passe n'est pas configuré chez Cloudflare, ou s'il fait moins de 12 caractères, Zina n'est pas servie du tout. Seule s'affiche une page « Cet espace n'est pas encore configuré ».
  - **Le mot de passe n'est nulle part dans le code.** C'est toi qui le saisis chez Cloudflare, comme « secret » chiffré. Je ne le connais pas et ne dois jamais le connaître.
  - Après le mot de passe, l'appareil reste connecté jusqu'à 6 mois : la connexion se renouvelle d'elle-même tant que tu utilises Zina. **Changer le mot de passe déconnecte tous les appareils.**
  - Un mauvais mot de passe est refusé avec un délai, pour ralentir les essais.
  - Le cookie de connexion est protégé :
    - il est illisible par le code de la page ;
    - il n'est envoyé qu'en HTTPS ;
    - il n'est jamais envoyé depuis un autre site.
  - Une connexion lancée depuis un autre site est refusée, et aucune redirection ne mène hors de Zina.
  - En-têtes de sécurité sur chaque réponse :
    - Zina ne charge que ses propres fichiers ;
    - elle ne peut pas être affichée dans un autre site ;
    - elle n'est pas indexée par les moteurs de recherche.
- **Les vérifications faites** :
  - 10 tests automatiques de la protection ;
  - un essai complet dans le moteur de Cloudflare, sur ma machine, avec un vrai navigateur :
    - page de mot de passe affichée ;
    - mauvais mot de passe refusé ;
    - entrée dans Zina avec le bon mot de passe ;
    - Zina utilisable hors connexion ;
    - session expirée signalée ;
    - fichiers refusés à un visiteur non connecté ;
  - une construction complète depuis zéro, comme Cloudflare la fera.
- **Dans Zina** : si la session expire, Zina continue de fonctionner hors connexion. Un message discret propose « Me reconnecter », pour recevoir les mises à jour.

## Ce que tu dois faire (environ 30 minutes, une seule fois)

### 1. Rendre le dépôt GitHub privé (2 minutes)

Je n'ai pas le droit de changer ce réglage moi-même : GitHub le réserve à la propriétaire.

1. Sur github.com, connecte-toi, puis ouvre le dépôt **Islam_appguide**.
2. **Settings** (dernier onglet, en haut).
3. Tout en bas de la page : **Danger Zone → Change repository visibility → Change visibility → Make private**.
4. Confirme en suivant les instructions de GitHub.

Mon accès au dépôt continue de fonctionner.

### 2. Choisir le mot de passe de Zina

- **Au moins 16 caractères.** Le plus simple : laisse l'iPhone en proposer un (« mot de passe fort ») et enregistre-le dans l'app **Mots de passe** de l'iPhone.
- Ne le donne à personne, **ni à moi**, et ne l'écris pas dans la conversation.

### 3. Créer le compte Cloudflare (gratuit, sans carte)

1. https://dash.cloudflare.com/sign-up : saisis ton e-mail et un mot de passe Cloudflare, **différent** de celui de Zina.
2. Confirme ton adresse avec l'e-mail reçu.
3. Active la **validation en deux étapes** : en haut à droite, l'icône du profil → **My Profile → Authentication → Two-Factor Authentication**.

### 4. Créer le projet Pages relié à GitHub

1. Dans le menu de gauche : **Workers & Pages** → **Create application**. Choisis l'onglet ou le lien **Pages**, puis **Import an existing Git repository**. Cloudflare propose aussi « Workers » : prends bien **Pages**.
2. **Connect GitHub** : GitHub demande d'installer l'application Cloudflare. Choisis **Only select repositories → Islam_appguide**, puis **Install & Authorize**.
3. Sélectionne **Islam_appguide** → **Begin setup**.
4. Remplis :
   - **Project name** : un nom peu évident, par exemple `zina-` suivi de quelques lettres. Il donne l'adresse `nom.pages.dev`.
   - **Production branch** : `zina-perso`
   - **Framework preset** : None
   - **Build command** : `npm run build`
   - **Build output directory** : `dist`
   - Ne touche pas à « Environment variables » pour l'instant.
5. **Save and Deploy**. La construction prend 2 à 4 minutes. Si tu ouvres l'adresse, tu verras « Cet espace n'est pas encore configuré » : c'est normal, la protection est fermée.

### 5. Enregistrer le mot de passe comme secret

1. Projet → **Settings → Variables and Secrets → Add**.
2. **Type : Secret** (chiffré, plus jamais lisible).
3. **Variable name** : `ZINA_PASSWORD`, exactement ainsi, en majuscules.
4. **Value** : ton mot de passe Zina → **Save**.
5. Cloudflare n'applique le secret qu'à une nouvelle publication. Va dans l'onglet **Deployments**, ouvre les **⋯** de la dernière publication → **Retry deployment**.

### 6. Empêcher toute autre publication

Projet → **Settings → Builds** (ou « Build ») → **Branch control** :
- **Production branch** : `zina-perso`, avec les déploiements automatiques activés ;
- **Preview branches : None.**

Seule `zina-perso` sera publiée. De toute façon, toute autre publication resterait fermée, puisqu'elle n'a pas de mot de passe.

### 7. M'envoyer l'adresse

Envoie-moi l'adresse `https://…pages.dev`, **sans le mot de passe**. Je vérifie de l'extérieur que :
- la page de mot de passe s'affiche ;
- aucun fichier de Zina n'est accessible sans connexion ;
- les en-têtes de sécurité sont présents.

### 8. Installer Zina sur ton iPhone

1. Dans **Safari**, ouvre l'adresse → saisis le mot de passe → **Entrer**.
2. Bouton **Partager** (carré avec une flèche) → **Sur l'écran d'accueil** → nom « Zina » → **Ajouter**.
3. Ouvre Zina **depuis l'icône**. L'iPhone redemande le mot de passe une fois, car l'icône a sa propre mémoire, séparée de Safari. Il peut le remplir pour toi depuis l'app Mots de passe.
4. Attends une minute avec une connexion internet, le temps que Zina s'enregistre pour le mode hors connexion.
5. Utilise toujours Zina **depuis l'icône** : c'est là que tes données sont enregistrées.

## Bon à savoir

- **Tes données restent sur ton iPhone.** Ni Cloudflare ni GitHub ne les reçoivent. Pense à les **exporter** régulièrement (Mon espace → Sauvegarde) : c'est ta seule copie tant que la synchronisation n'est pas activée.
- **Mises à jour** : quand j'envoie une nouvelle version sur `zina-perso`, Cloudflare la publie. Ta Zina la récupère à l'ouverture suivante, avec une connexion internet.
- **Quotas gratuits de Cloudflare** : 100 000 requêtes par jour, largement assez pour une personne. Si le quota était dépassé un jour, Zina continuerait de fonctionner hors connexion.
- **Limite honnête** : sans le système de Cloudflare à 0 € avec carte, la protection repose sur la solidité de ton mot de passe. Avec 16 caractères aléatoires et le délai après chaque erreur, le deviner est hors de portée en pratique.
- **Mot de passe perdu ou à changer** : remplace le secret `ZINA_PASSWORD` dans Cloudflare, puis relance une publication (étape 5). Tous les appareils devront le saisir de nouveau. Tes données restent intactes sur l'iPhone.
