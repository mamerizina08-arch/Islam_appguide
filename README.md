# Islam_appguide — Zina

Application guide islam : **Zina**, une application islamique personnelle, élégante et privée (iPhone, iPad, ordinateur).

## Documents du projet

- [Étape 1 — Audit et plan](docs/ETAPE-1-AUDIT-ET-PLAN.md)
- [Décisions validées](docs/DECISIONS.md)
- [Étape 2 — Bilan](docs/ETAPE-2-BILAN.md)

## Lancer l'application en local

Prérequis : Node.js 22 ou plus récent.

```bash
npm install        # installe les dépendances (une seule fois)
npm run dev        # lance l'app sur http://localhost:5173
```

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm test` | Lance les tests automatiques |
| `npm run typecheck` | Vérifie le code TypeScript |
| `npm run build` | Construit la version de production (dossier `dist/`) |
| `npm run preview` | Affiche la version de production en local |
| `npm run screenshots` | Captures iPhone, iPad et ordinateur, en français et en arabe (dossier `screenshots/`) |

## Organisation du code

```
src/
  styles/tokens.css        Système visuel : couleurs, polices, espacements, animations
  components/              Composants réutilisables (cartes, boutons, icônes, étiquettes de source…)
  app/                     Structure de l'app : navigation, routes, barre d'onglets / rail / menu latéral
  features/dashboard/      Accueil
  pages/                   Rubriques, paramètres, pages des sections à venir
  i18n/                    Français, anglais, arabe (droite à gauche)
  lib/                     Dates (grégorien et hégirien), préférences de l'appareil
  data/demo.ts             Données d'exemple de l'étape 2 (aucun contenu religieux)
  test/                    Tests automatiques
```

## Crédits et licences des données

- **Horaires de prière et Qibla :** bibliothèque [adhan](https://github.com/batoulapps/adhan-js) (licence MIT), calcul sur l'appareil.
- **Villes :** [GeoNames](https://www.geonames.org) (licence CC BY 4.0), voir `public/data/ATTRIBUTION.md`.
- **Polices :** Cormorant Garamond, DM Sans, IBM Plex Sans Arabic (licence SIL Open Font License), via Fontsource.
