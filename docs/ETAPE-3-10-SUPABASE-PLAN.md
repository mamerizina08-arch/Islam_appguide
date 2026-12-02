# Étape 3.10 — Plan : comptes et synchronisation (Supabase)

_Plan validé le 2 décembre 2026. Code de Zina et scripts prêts et testés. Rien n'a encore été créé chez Supabase._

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

## Les étapes, pour toi (je t'accompagne une par une, et tu me confirmes chaque étape)
| Étape | Où | Ce que tu fais |
|---|---|---|
| A | supabase.com | Créer ton compte Supabase (gratuit) et activer la double authentification du compte. |
| B | Supabase | Créer un projet « zina », région Europe, offre gratuite. Le mot de passe de la base reste chez toi. |
| C | Supabase › Authentication | **Fermer les inscriptions** (aucune nouvelle personne ne pourra créer de compte). |
| D | Supabase › Authentication › Users | **Créer ton propre compte Zina** (e-mail et mot de passe), confirmé directement. Aucun e-mail de confirmation à gérer. |
| E | Supabase › SQL Editor | Exécuter le script 1, puis le script 2 de test. **Le test doit afficher « TOUT EST RÉUSSI » (14/14)**, sinon on s'arrête. |
| F | Zina › Paramètres › Compte et synchronisation | Saisir l'adresse du projet et la clé publique, te connecter, lancer la vérification de Zina, puis activer la synchronisation. |

> **Préalable de l'étape F :** Zina doit être ouverte sur un appareil à toi, soit sur ton ordinateur (installation locale), soit en ligne. C'est une décision à prendre (voir le bilan).

## Ce que je développe
- Écran de connexion (e-mail et mot de passe) et de déconnexion. Pas d'inscription dans Zina : ton compte est créé dans Supabase (étape D).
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
