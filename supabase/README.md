# Supabase — scripts de Zina

| Fichier | Rôle |
|---|---|
| `01_zina_schema.sql` | Crée la table `user_records`, les règles de sécurité par ligne (RLS) et la fonction d'envoi groupé. Relançable sans risque. |
| `02_test_confidentialite.sql` | Simule deux utilisatrices fictives et un visiteur non connecté, et vérifie 14 points de confidentialité. Affiche « TOUT EST RÉUSSI » ou les échecs, puis efface les utilisatrices fictives. |
| `tests/run-local.sh` | Rejoue ces scripts sur un PostgreSQL local qui imite Supabase, puis introduit volontairement des failles pour vérifier que le test les détecte. |

**Règle :** la synchronisation ne doit être activée que si le script 2 affiche « TOUT EST RÉUSSI » (14 / 14) sur le projet réel.
