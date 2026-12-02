# Étape 4 — Rapport sur les sources religieuses

_Vérifié le 2 décembre 2026, directement sur les sites officiels. Seules les pages de licences, de conditions et de documentation, ainsi que les **listes** des traductions (titres, traducteurs, versions), ont été consultées. **Aucun texte religieux n'a été téléchargé.**_

---

## 1. Tanzil — texte du Coran

**Page lue :** tanzil.net/docs/text_license (texte exact) :

> Tanzil Quran Text — Copyright (C) 2007-2021 Tanzil Project — License: Creative Commons Attribution 3.0
> - Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.
> - This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.
> - This copyright notice shall be included in all verbatim copies of the text […].

**Ce que cela permet :** intégrer le texte arabe complet dans Zina, y compris hors connexion, **sans aucune modification**, avec la mention « Tanzil Project », un lien vers tanzil.net et la notice de copyright.

**Traductions proposées par Tanzil** (page tanzil.net/trans) :
> The translations provided at this page are for non-commercial purposes only. If used otherwise, you need to obtain necessary permission from the translator or the publisher.

Tanzil précise aussi : « *we cannot guarantee their authenticity and/or accuracy* ». La traduction française de **Hamidullah** n'est disponible que là, pour un usage **non commercial**.

**Verdict :** ✅ texte arabe utilisable. ⚠️ Les traductions de Tanzil sont limitées à un usage non commercial et sans garantie d'exactitude de la part de Tanzil.

---

## 2. QuranEnc — traductions du sens du Coran

**Page lue :** quranenc.com/fr/home/about, « Terms and Policies » (texte exact) :

> Contents of the translations can be downloaded and re-published, with the following terms and conditions:
> 1. No modification, addition, or deletion of the content.
> 2. Clearly referring to the publisher and the source (QuranEnc.com).
> 3. Mentioning the version number when re-publishing the translation.
> 4. Keeping the transcript information inside the document.
> 5. Notifying the source (QuranEnc.com) of any note on the translation.
> 6. Updating the translation according to the latest version issued from the source (QuranEnc.com).
> 7. Inappropriate advertisements must not be included […].

**API :** publique, sans clé. Téléchargement complet possible (base SQLite ou CSV) depuis quranenc.com.

**Traductions réellement disponibles via l'API** (liste officielle, 77 traductions au total) :

| Langue | Clé | Traduction | Version | Mise à jour |
|---|---|---|---|---|
| Français | `french_rashid` | Rachid Maach (traduit par Rashid Ma'ash) | 1.0.3 | juin 2026 |
| Français | `french_montada` | Noor International Center (traduit par Dr Nabil Rudwan) | 1.0.0 | juin 2025 |
| Anglais | `english_saheeh` | Noor International Center (Saheeh International) | 1.1.2 | juin 2025 |
| Anglais | `english_rwwad` | Rowwad Translation Center | 1.0.21 | novembre 2026 |
| Anglais | `english_hilali_khan` | Hilali et Khan | 1.1.3 | novembre 2026 |

**Constats importants :**
- La traduction **Hamidullah** et le tafsir **Al-Mukhtasar** (français) apparaissent sur le site, mais **ne figurent pas dans l'API actuelle**. Je ne peux donc pas les intégrer depuis QuranEnc dans les conditions décrites ci-dessus.
- QuranEnc propose aussi un texte arabe Uthmani (Hafs) avec la police « KFGQPC Uthmanic Hafs ». **La licence de cette police n'est pas précisée** sur les pages lues : elle n'est pas utilisable tant qu'elle n'est pas vérifiée.

**Verdict :** ✅ Deux traductions françaises et trois anglaises utilisables, à afficher sans modification, avec le nom de l'éditeur et la version, et à tenir à jour. ❌ Hamidullah et Al-Mukhtasar ne sont pas disponibles par cette voie.

---

## 3. HadeethEnc — hadiths traduits

**Pages lues :** hadeethenc.com/fr/home et son résumé officiel (llms.txt) :

> HadeethEnc.com publishes authentic Prophetic hadiths with a concise explanation, benefits, word meanings, grading and sources, translated into more than 90 languages. Content is free to use with attribution.
> Usage terms:
> - Do not modify, add to or delete from the content.
> - Clearly cite the publisher and the source (HadeethEnc.com) and link to the hadith page.
> - Mention the translation version when republishing.

Téléchargements gratuits (CSV, SQLite) par langue. Le site indique que « *Downloading files indicates acceptance of the Terms and Policies* ».

**Constats :**
- Chaque hadith comporte son **degré d'authenticité**, ses **sources**, une **explication** et ses **enseignements** : c'est précisément ce que demande le cahier des charges.
- Le degré affiché est **celui donné par HadeethEnc**. Zina l'indiquera toujours ainsi (« Degré selon HadeethEnc »).
- La documentation détaillée de l'API est hébergée sur un site tiers (Postman), que je n'ai pas demandé à ouvrir. Les fichiers téléchargeables suffisent.

**Verdict :** ✅ Utilisable pour les hadiths, les invocations issues de la Sunna et leurs mérites, à condition de ne rien modifier, de citer et de lier chaque hadith et d'indiquer la version.

---

## 4. Quran Foundation (Quran.com)

**Page lue :** api-docs.quran.foundation, « Content and attribution requirements » :

> Credit Quran Foundation where its data is surfaced: "Quran data provided by Quran Foundation." Credit translations, tafsir editions, and recitations by their named source or edition […]
> In brief: supported offline resources sync at least every seven days when connectivity permits […]

**Ce que cela implique :**
- Il faut **créer un compte développeur** (Developer Console) et déclarer une application, qui est ensuite **examinée** par Quran Foundation.
- Une **clé secrète** est nécessaire. Elle ne doit jamais se trouver dans l'app : il faudrait un petit serveur, par exemple une fonction Supabase.
- Les contenus gardés hors connexion doivent être **resynchronisés au moins tous les 7 jours**.
- En échange, cette source donne accès aux **tafsirs** (Ibn Kathir, Muyassar…) et aux **récitations audio**.

**Verdict :** ⏸️ Source riche mais exigeante : création de compte, examen, serveur. Elle demande ton accord avant toute démarche.

---

## 5. Ce qui reste sans source autorisée à ce jour

| Besoin | Situation |
|---|---|
| Explication simple de chaque verset (Al-Mukhtasar) | Non disponible via l'API QuranEnc. Possible via Quran Foundation (à vérifier après inscription). |
| Tafsirs reconnus | Quran Foundation uniquement (inscription nécessaire). |
| Contexte de révélation | Aucune source autorisée identifiée. Zina affichera « Non disponible ». |
| Récitation audio du Coran | Quran Foundation (inscription). Les audios de QuranEnc sont des **lectures des traductions**, pas des récitations. |
| Police coranique | Amiri Quran (licence libre OFL), prévue depuis l'étape 1. Rendu à vérifier avec le texte Tanzil. La police KFGQPC reste à vérifier. |

---

## 6. Ce que je propose d'intégrer en premier (après ton autorisation)

1. **Texte arabe : Tanzil** (Uthmani), avec la notice, la mention et le lien exigés.
2. **Traductions françaises : Rachid Maach et Noor International** (QuranEnc), au choix dans les paramètres, avec le nom du traducteur, l'éditeur et le numéro de version toujours visibles.
3. **Traductions anglaises : Saheeh International** (QuranEnc). Rowwad et Hilali-Khan sont possibles en option.
4. **Hadiths : HadeethEnc** (français, anglais, arabe), comme base vérifiable des invocations de la Sunna, avec degré, sources et lien.
5. **Tafsir, contexte de révélation, récitations :** affichés « Non disponible » tant qu'aucune source autorisée n'est en place.

**Fichiers à télécharger** (tous depuis des sites déjà autorisés) :
- le texte Tanzil (environ 1,5 Mo) ;
- 3 à 5 traductions QuranEnc (environ 1 à 3 Mo chacune) ;
- HadeethEnc en 3 langues (quelques Mo).

**Vérifications après téléchargement :**
- empreinte de chaque fichier ;
- 6 236 versets présents ;
- concordance sourate/verset entre le texte arabe et chaque traduction ;
- aucun texte modifié ;
- la date de vérification et la version enregistrées pour chaque contenu.
