# Étape 4 — Avancement : contenus religieux vérifiés

_2 décembre 2026_

## Téléchargements (autorisés le 2 décembre 2026)

| Contenu | Version | Vérifications |
|---|---|---|
| Tanzil — texte Uthmani (affichage) | 1.1 | 6 236 versets, bloc de licence CC BY 3.0 présent et identique, empreinte SHA-256 conservée |
| Tanzil — texte simple (recherche uniquement) | 1.1 | idem |
| QuranEnc — Rachid Maach (fr) | 1.0.3 | version identique à celle annoncée par l'API, bloc d'information présent, 6 236 versets, aucun doublon ni manque |
| QuranEnc — Noor International (fr) | 1.0.0 | idem |
| QuranEnc — Saheeh International (en) | 1.1.2 | idem |
| HadeethEnc — fr / en / ar | 1.17.0 / 1.25.0 / 1.8.0 | empreintes conservées, bloc d'information présent ; 232 hadiths des catégories invocations et rappel extraits **sans modification** (109 en français, 176 en anglais, 232 en arabe) |

Provenance complète : `content-sources/RETRIEVAL.json`, `public/content/manifest.json`, et l'écran **Sources et licences** dans Zina.
Hamidullah et Quran Foundation : non intégrés (décision du 2 décembre 2026).

## Ce qui fonctionne (vérifié)
- **Lecteur du Coran** : 114 sourates, texte Uthmani avec police Amiri Quran (OFL), traduction au choix (Rachid Maach, Noor International, Saheeh International ou arabe seul), notes du traducteur, recherche (sourate, numéro, mot en français, anglais ou arabe), fiche de chaque verset, autres traductions, favoris, marque-pages, note personnelle, historique, reprise de la lecture.
- **Fiche verset** : explication simple, approfondie, tafsir, contexte de révélation et audio affichés « Non disponible » : aucune source autorisée n'est intégrée, rien n'est inventé.
- **Bibliothèque d'invocations** (HadeethEnc) : 17 catégories (adhkar du matin et du soir, invocations transmises, adversité, maison, prière, repentir, mérites du rappel et de l'invocation…), recherche, fiche avec texte arabe, traduction HadeethEnc si elle existe (sinon arabe seul, signalé), explication et enseignements de HadeethEnc, **degré selon HadeethEnc**, source, lien et version. Translittération et audio : « non disponible dans la source ».
- **Accueil** : verset du jour (parmi les versets dont la traduction est une phrase complète, pour éviter les fragments) et rappel du jour (hadith avec degré et source).
- **Mon espace** : favoris, marque-pages, notes sur des versets, historique de lecture.
- **Hors connexion** : Coran, traductions et hadiths gardés sur l'appareil (vérifié Internet coupé).
- **Tests de fidélité** : chaque verset et chaque traduction comparés caractère par caractère aux fichiers officiels ; chaque hadith vérifié (degré, source, lien vers sa propre page).

## Limites connues
- Les numéros de hadiths dans les recueils ne sont pas fournis par HadeethEnc : Zina n'en affiche aucun.
- Pas encore de tafsir, de contexte de révélation, de récitation audio, de translittération des invocations (aucune source autorisée).
- 99 noms d'Allah, histoires des prophètes, apprendre l'islam / la prière / l'arabe : aucune source vérifiée intégrée pour l'instant.

## Rubriques d'apprentissage (HadeethEnc)

- **Apprendre l'islam** (`/apprendre`), **Apprendre à prier** (`/prier`) et **Histoires des prophètes** (`/prophetes`) affichent les hadiths que HadeethEnc classe dans ses propres catégories (voir `src/features/learn/topics.ts`). Chaque hadith garde son degré, ses sources, l'explication HadeethEnc et le lien vers sa page.
- Aucun classement par mot-clé ni texte rédigé par Zina. *La patience* et *la gratitude* n'ont pas de catégorie HadeethEnc : « Non disponible pour l'instant ».
- Les récits détaillés des prophètes, le guide pas à pas de la prière, les explications par thème et les quiz attendent une source autorisée.
- Contenu HadeethEnc : fr v1.17.0 (1 148 hadiths), en v1.25.0 (1 498), ar v1.8.0 (2 285).
- Hors connexion : le français et l'arabe sont disponibles dès la première visite (précache de 25 Mo). L'anglais est conservé après sa première utilisation.

## 99 noms d'Allah — IslamHouse (vérification du 2 décembre 2026)

- Politique de réutilisation : publiée dans le dépôt GitHub de l'organisation **IslamHouse-API**. Le site islamhouse.com renvoie lui-même à cette organisation : la politique est donc officielle. Elle autorise l'usage dans les applications et le stockage hors connexion, sans demande préalable, à condition de ne pas modifier le texte, de citer IslamHouse.com avec l'auteur, le traducteur et l'éditeur, et de garder la version à jour. Une confirmation écrite peut être demandée à admin@islamhouse.com.
- Le site lui-même n'a pas de page de conditions, et la documentation de l'API (Postman) n'en contient pas.
- Candidats en français (seules les fiches ont été lues, rien n'a été téléchargé) :
  - « Les 99 noms magnifiques d'Allah » (article 559431) : liste retenue par Mohammed ibn Othaymine ; source : Bureau de prédication de Rabwah (Riyad) ; PDF de 380 Ko.
  - « ALLAH Ses Beaux Noms » (livre 2835711) : Naji Ibrahim Arfaj ; PDF de 8,1 Mo.
- Les deux sont des PDF : un texte fidèle doit être extrait puis vérifié ligne par ligne. Le téléchargement demande aussi d'autoriser l'hôte d1.islamhouse.com.
- À noter : l'API d'IslamHouse a une section « Quran » avec des récitations. C'est une piste pour l'audio, à vérifier.
