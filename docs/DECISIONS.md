# Décisions validées

_Mises à jour au fil du projet. Date de validation : 1er décembre 2026._

| # | Sujet | Décision |
|---|---|---|
| 1 | Architecture | PWA d'abord (React + TypeScript + Vite). App iPhone avec le même code (Capacitor) éventuellement plus tard. |
| 2 | Comptes et synchronisation | Supabase. Confidentialité absolue : toutes les données personnelles (journal, prières, objectifs, notes, favoris, statistiques) sont privées, protégées par des règles de sécurité au niveau de la base (RLS) et vérifiées par des tests. |
| 3 | Apple Developer | Pas maintenant. Décision reportée. |
| 4 | Narration | Voix du navigateur (gratuite), toujours étiquetée « voix de synthèse ». |
| 5 | Journal | Pas de phrase secrète. Protection : compte sécurisé, RLS, chiffrement standard en transit et au repos côté Supabase, verrouillage de session. |
| 6 | Relecture religieuse | Aucune personne qualifiée disponible. Règle stricte : seules les citations de sources identifiées sont présentées comme certaines. Tout texte pédagogique reste visiblement marqué « Explication pédagogique — à valider ». |
| 7 | Traductions du Coran | Plusieurs traductions françaises (nom du traducteur affiché), choix dans les paramètres, textes jamais modifiés. |
| 8 | Prières | Ville et méthode de calcul choisies et modifiables dans les paramètres. |
| 9 | Social | Aucune dimension sociale, aucun classement, aucune comparaison. |
| 10 | Parcours | Aucun parcours imposé : toutes les rubriques sont accessibles librement. |
| 11 | Mise en ligne | Reportée. Aucune mise en ligne sans autorisation explicite. |
| 12 | Supabase | Confirmé. Chaque étape (création de compte, configuration) est expliquée et confirmée avant d'être faite. |
| 13 | Icône | Validée : Z italique rose profond, cercle rose poudré, filet doré. |
| 14 | Chiffres en arabe | Chiffres latins (14:10). |
| 15 | Lieu des prières | Liste de villes intégrée (hors connexion). GPS uniquement sur autorisation. Aucune localisation envoyée à un service extérieur sans accord. |
| 16 | Connexion (future) | E-mail et mot de passe. |
| 17 | Tables Supabase | Scripts préparés par Claude, exécutés par l'utilisatrice dans l'éditeur Supabase. Aucune clé secrète ni mot de passe transmis. |
| 18 | Mode sombre | Ajouté pendant l'étape 3 : élégant, doux, cohérent avec l'identité de Zina. |
| 19 | Suivi des prières | Deux états seulement : effectuée / non cochée. |
| 20 | Façon de travailler | À partir de l'étape 3.3 : Claude avance de façon autonome sur ce qui est validé, prend les décisions techniques courantes et fait des points réguliers. Accord obligatoire avant : nouvelle fonctionnalité ou changement important du cahier des charges, paiement, création de compte ou autorisation externe, mise en ligne, confidentialité/sécurité/partage des données, changement significatif du fonctionnement ou de l'apparence. |
| 21 | Défis | La progression ne montre que ce qui a été accompli : aucun jour manqué signalé, aucune série interrompue. |

## 22. Version personnelle sur iPhone (2 décembre 2026)

- Hébergement : Cloudflare Pages, depuis la branche `zina-perso`, qui ne reçoit que des versions testées.
- Protection : mot de passe vérifié par une fonction Cloudflare, sans carte bancaire (choix de l'utilisatrice, qui écarte Cloudflare Access). Le mot de passe est un secret Cloudflare saisi par elle seule. La protection est fermée par défaut.
- Dépôt GitHub : à rendre privé par l'utilisatrice (réglage réservé à la propriétaire).
- 99 noms d'Allah : la liste IslamHouse (Ibn Othaymine) a été examinée mais n'est pas intégrée (voir `99-NOMS-EXAMEN-ISLAMHOUSE.md`).
