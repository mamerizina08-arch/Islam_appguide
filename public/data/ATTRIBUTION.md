# Données des villes

`cities.json` est dérivé de **GeoNames** (https://www.geonames.org), fichier `cities5000`
(villes de plus de 5 000 habitants), avec les noms français et arabes issus de `alternateNamesV2`.

- Licence : Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/)
- Version : extraction du 1er décembre 2026
- Données fournies « en l'état », sans garantie d'exactitude (selon GeoNames)
- Transformation : sélection des champs utiles (nom, noms FR/AR, pays, région, coordonnées arrondies à 4 décimales, fuseau horaire, population), tri par population.
- Régénération : `node scripts/build-cities.mjs <dossier> <date>` (voir l'en-tête du script).
