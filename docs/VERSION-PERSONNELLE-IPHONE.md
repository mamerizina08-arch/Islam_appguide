# Ta version personnelle de Zina sur iPhone

_Guide préparé le 2 décembre 2026, d'après la documentation officielle de Cloudflare lue le même jour. **Rien n'est en ligne et aucun compte n'a été créé.** Chaque étape marquée « Toi » attend ton accord._

## Le principe

- Zina est déposée chez **Cloudflare Pages** (gratuit), à une adresse du type `https://zina-xxxx.pages.dev`.
- **Cloudflare Access** se place devant cette adresse. Seule ton adresse e-mail est autorisée : à chaque connexion, Cloudflare t'envoie un code à usage unique (valable 10 minutes). Une autre adresse ne reçoit jamais de code.
- Sur l'iPhone, tu ouvres l'adresse dans Safari, puis **Partager → Sur l'écran d'accueil**. Zina s'ouvre ensuite comme une application, en plein écran, **même hors connexion**.
- Tes données (journal, défis, favoris…) **restent sur ton iPhone**. Elles ne passent jamais par Cloudflare ni par GitHub. Cloudflare ne voit que ton e-mail de connexion et l'historique des connexions.

## Ce qu'il faut savoir avant de dire oui

1. **Moyen de paiement demandé.** Cloudflare l'écrit clairement : pour créer l'organisation Zero Trust, même avec l'offre gratuite, « this step is still needed but you will not be charged ». Il faut donc saisir une carte ou un compte PayPal, **sans être débitée**.
   - **Si tu préfères ne rien saisir**, il existe une autre solution : un **mot de passe** que je programme dans une petite fonction Cloudflare, et que tu choisis toi-même dans le tableau de bord Cloudflare (jamais dans la conversation). C'est gratuit et sans carte, mais un peu moins robuste qu'un code envoyé par e-mail.
2. **Ton dépôt GitHub est actuellement public.** Il ne contient aucune donnée personnelle, mais je te conseille de le rendre **privé** : GitHub → le dépôt → Settings → General → Danger Zone → Change visibility → Private. Cloudflare fonctionne avec un dépôt privé.
3. **Mises à jour.** Je propose une branche dédiée, `zina-perso`, que Cloudflare surveille. Je n'y envoie **que des versions testées**, et je te préviens à chaque fois. Ta Zina se met à jour toute seule à l'ouverture suivante, avec une connexion internet. Le développement continue sur l'autre branche sans jamais toucher ta version.
4. **Jamais rien de public, même quelques minutes.** Au tout début, `zina-perso` ne contient qu'une page vide (« Bientôt »). La vraie Zina n'y arrive **qu'après** l'activation et la vérification de la protection.

## Les comptes nécessaires

| Compte | Pourquoi | Coût |
|---|---|---|
| Cloudflare (à créer) | Héberger Zina et protéger l'accès | Gratuit, mais moyen de paiement demandé pour Zero Trust (voir le point 1) |
| GitHub (tu l'as déjà) | Cloudflare y lit le code de Zina (autorisation limitée à ce seul dépôt) | Gratuit |

Aucun compte Apple Developer, aucun Mac, aucune installation sur ordinateur.

## Les étapes (environ 30 à 45 minutes, une seule fois)

**Étape 0 — Moi.** Je crée la branche `zina-perso`, avec seulement une page « Bientôt ». _J'ai besoin de ton autorisation pour envoyer cette branche sur GitHub._

**Étape 1 — Toi.** Créer un compte sur https://dash.cloudflare.com/sign-up et **activer la validation en deux étapes** (Cloudflare le recommande).

**Étape 2 — Toi, avec mon guidage écran par écran.**
1. Workers & Pages → Create → Pages → **Import an existing Git repository**.
2. Autoriser l'application Cloudflare sur GitHub en choisissant **« Only select repositories » → Islam_appguide** (pas tous tes dépôts).
3. Réglages de construction :
   - Production branch : `zina-perso`
   - Build command : `npm run build`
   - Build output directory : `dist`
4. Nom du projet : il donne l'adresse `nom.pages.dev`. Choisis un nom peu évident, par exemple `zina-` suivi de quelques lettres.
5. Ensuite, dans Settings → Builds → Branch control, mets **Preview branches : None**, pour qu'aucune autre branche ne soit publiée.

**Étape 3 — Toi.** Dans le tableau de bord, **Zero Trust** :
- choisir un nom d'équipe ;
- choisir l'offre **Free** ;
- saisir le moyen de paiement (non débité) ;
- ajouter la méthode de connexion **One-time PIN**.

**Étape 4 — Toi, guidée.** Protéger l'adresse principale (procédure officielle : « Enable Access on your `*.pages.dev` domain ») :
1. Projet Pages → Settings → **Enable access policy**.
2. Manage → l'application créée → Configure → retirer le `*` du sous-domaine → Save.
3. Revenir dans Settings → **Enable access policy** à nouveau. Il doit y avoir deux règles : une pour `nom.pages.dev` et une pour `*.nom.pages.dev`.
4. Dans chaque règle : **Include → Emails → ton adresse uniquement**. Durée de session : **1 mois**, la durée maximale.

**Étape 5 — Nous deux.** On vérifie :
- en navigation privée, l'adresse affiche la page de connexion de Cloudflare ;
- avec une autre adresse e-mail, aucun code n'est reçu ;
- avec ton adresse, tu vois « Bientôt ».

**Étape 6 — Moi.** J'envoie la vraie Zina sur `zina-perso`. Cloudflare la construit en quelques minutes.

**Étape 7 — Toi, sur l'iPhone.**
1. Safari → l'adresse → saisir ton e-mail → saisir le code reçu.
2. **Partager → Sur l'écran d'accueil → Ajouter.**
3. Ouvre Zina **depuis l'icône**. La première fois, l'iPhone peut redemander le code, car l'icône a sa propre mémoire, séparée de Safari.
4. Utilise toujours Zina **depuis l'icône** : c'est là que tes données sont enregistrées.

## Ce que j'ai déjà préparé (sans rien mettre en ligne)

- **En-têtes de sécurité** générés à chaque construction :
  - Zina ne charge que ses propres fichiers ;
  - la page ne peut pas être affichée dans un autre site ;
  - aucune adresse n'est transmise aux autres sites ;
  - les moteurs de recherche sont invités à ne pas indexer Zina.
  Vérifié dans un vrai navigateur : aucun blocage, et le mode hors connexion s'installe bien.
- Le fichier de description de l'application est chargé avec le cookie de connexion, pour que l'icône et le nom « Zina » s'installent correctement derrière la protection.

## Points à vérifier ensemble sur ton iPhone

- **Après un mois**, la connexion expire. Zina continue de s'ouvrir avec ses fichiers enregistrés, mais les mises à jour ne passent plus tant que tu ne t'es pas reconnectée. Si l'iPhone ne propose pas de lui-même la reconnexion, j'ajouterai dans Paramètres un bouton « Se reconnecter pour recevoir les mises à jour ».
- **Sauvegardes** : exporte régulièrement tes données depuis Mon espace. C'est la seule copie tant que la synchronisation Supabase n'est pas activée.

## Tes décisions

1. **Cloudflare Access avec un moyen de paiement non débité**, ou la **solution par mot de passe**, sans carte ?
2. Puis-je créer et utiliser la branche **`zina-perso`**, réservée à ta version personnelle ?
3. Veux-tu rendre ton dépôt GitHub **privé** ? C'est mon conseil.
