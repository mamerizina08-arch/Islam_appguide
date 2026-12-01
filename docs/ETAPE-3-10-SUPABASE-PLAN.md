# Étape 3.10 — Plan : comptes et synchronisation (Supabase)

_Proposition à valider. Rien n'a été créé ni configuré._

## Ce que cela apporte
- Tes données sont synchronisées entre ton iPhone, ton iPad et ton ordinateur.
- Une copie de sauvegarde existe en dehors de l'appareil.
- L'app continue de fonctionner sans connexion : la synchronisation se fait quand la connexion revient.

## Principe de sécurité
- **Une seule table** dans la base contient tes données. Chaque ligne porte ton identifiant d'utilisatrice.
- **Règles de sécurité au niveau de la base (RLS)** : la base elle-même refuse toute lecture ou modification d'une ligne qui n'appartient pas à la personne connectée. Ce n'est pas l'app qui filtre : c'est la base qui bloque.
- **La clé secrète du projet n'est jamais utilisée par l'app** et ne m'est jamais transmise.
- L'app utilise uniquement l'**adresse du projet** et la **clé publique**. Elles sont publiques par conception : seules, elles ne donnent accès à rien sans connexion à un compte, grâce aux règles RLS.
- **Limite honnête :** sans phrase secrète (ton choix), les données sont chiffrées sur les serveurs de Supabase, mais pas avec une clé que toi seule connais. Un administrateur de Supabase pourrait techniquement y accéder, comme pour la plupart des services en ligne.

## Les étapes, pour toi (je te guiderai écran par écran)
1. **Créer un compte Supabase** (offre gratuite) sur supabase.com, avec ton e-mail. Je te recommande d'activer la double authentification de ce compte.
2. **Créer un projet** nommé « zina » :
   - choisir une **région en Europe** ;
   - choisir un **mot de passe de base de données** solide, à garder pour toi : je n'en ai jamais besoin.
3. **Coller deux scripts SQL** que je prépare dans l'éditeur SQL de Supabase :
   - le script de création de la table et des règles de sécurité ;
   - un **script de test de confidentialité** qui simule deux utilisatrices et affiche « RÉUSSI » ou « ÉCHEC » pour chaque vérification (l'une ne peut ni lire, ni modifier, ni supprimer les données de l'autre). Il s'exécute entièrement dans Supabase, sans aucune clé à me transmettre.
4. **Régler la connexion** : e-mail et mot de passe, confirmation de l'e-mail obligatoire.
5. **Créer ton compte dans Zina**, puis **fermer les inscriptions** dans Supabase (option « autoriser les nouvelles inscriptions » désactivée). Personne d'autre ne pourra alors créer de compte. Tu pourras les rouvrir plus tard pour tes proches.
6. **Indiquer à Zina l'adresse du projet et la clé publique.**

## Ce que je développe
- Écran de connexion et de création de compte (e-mail et mot de passe), déconnexion, mot de passe oublié.
- Synchronisation « local d'abord » :
  - envoi des éléments modifiés, puis récupération des changements des autres appareils ;
  - pour un même élément, la version la plus récente l'emporte ;
  - les suppressions se propagent.
- Indicateur discret « Synchronisé / En attente de connexion ».
- Rien n'est envoyé tant que tu ne t'es pas connectée.
- Tests automatiques de la synchronisation (sans serveur), et le script de test de confidentialité côté base.

## Autorisations à prévoir
- **Accès réseau** : pour que je puisse tester la synchronisation depuis l'environnement de développement, il faudra autoriser l'adresse de ton projet Supabase (une demande te sera présentée, que tu pourras refuser).

## Coûts
- Offre gratuite. Les limites exactes (taille de la base, mise en pause d'un projet inactif) sont à vérifier sur la page des tarifs de Supabase au moment de la création. Aucun paiement n'est nécessaire.
