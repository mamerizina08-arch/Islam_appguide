# Étape 1 — Audit et plan

_Date de l'audit : 1er décembre 2026. Ce document doit être validé avant toute écriture de code._

---

## 1. État du projet existant

| Élément | Constat |
|---|---|
| Fichiers | Un seul fichier : `README.md` (2 lignes : « Islam_appguide / Application guide islam ») |
| Code | Aucun |
| Technologies | Aucune encore choisie |
| Historique Git | Un seul commit (« Initial commit »), identique sur `main` et sur la branche de travail |

**Conclusion :** on part d'une page blanche. Il n'y a aucun travail existant à supprimer ou à remplacer. Le README sera complété plus tard, sans perdre son contenu actuel.

---

## 2. Architecture proposée

### 2.1 Les trois options sérieuses

| | **A. PWA seule** (site web installable) | **B. Web + Capacitor** (recommandée) | **C. Application native (Expo / React Native)** |
|---|---|---|---|
| Principe | Un site qu'on « ajoute à l'écran d'accueil » | Le même code web, utilisable comme PWA **et** emballé plus tard en vraie app iOS | Une app mobile qui peut aussi produire une version web |
| iPhone / iPad / ordinateur | Oui | Oui | Oui (le web est moins abouti) |
| Coût pour commencer | 0 € | 0 € | 0 € en test, 99 $/an pour l'installer durablement sur iPhone |
| Notifications iOS | Uniquement des notifications **envoyées par un serveur**, et seulement si l'app est ajoutée à l'écran d'accueil (iOS 16.4 minimum). Safari ne gère pas les notifications **programmées localement**. | Phase 1 : comme A. Phase 2 (app native) : notifications locales programmées, fiables, même hors connexion | Notifications locales fiables |
| Audio en arrière-plan | Limité et peu fiable sur iOS | Fiable en version native | Fiable |
| Typographie arabe du Coran | Excellente (polices web OpenType) | Excellente | Bonne, mais plus de travail |
| Animations et design raffiné | Excellent | Excellent | Bon |
| Hors connexion | Oui (Service Worker + stockage local) | Oui | Oui |

### 2.2 Ma recommandation : option B, en deux temps

**Phase 1 — PWA (gratuite, utilisable tout de suite)**
Tu pourras utiliser l'application sur iPhone, iPad et ordinateur dès les premières étapes, sans payer de compte Apple.

**Phase 2 — Version native iOS avec Capacitor (quand tu le décideras)**
On emballe **le même code** dans une vraie application iOS. On gagne alors des notifications de prière fiables (programmées sur le téléphone, même sans Internet) et une lecture audio en arrière-plan sans coupure. Pour cela il faut un compte Apple Developer (99 $/an). Aucun code n'est à réécrire.

**Pourquoi ce choix et pas un autre :**
- L'affichage du texte arabe du Coran (ligatures, signes de récitation) et la finesse du design sont les points les plus importants de ton cahier des charges. C'est sur le web qu'ils sont le mieux maîtrisés.
- Une PWA seule ne permet pas de notifications de prière fiables sur iPhone. Ce serait mentir de dire le contraire. Capacitor règle ce problème sans tout recommencer.
- Une app 100 % native (option C) imposerait les coûts Apple dès le début et compliquerait la version ordinateur.

**Limites honnêtes de ce choix :**
- En phase 1, sur iPhone, les notifications ne marcheront que si l'app est ajoutée à l'écran d'accueil et que tu acceptes la permission. Elles dépendront d'un serveur qui les envoie à l'heure de chaque prière.
- En phase 1, l'audio peut s'interrompre quand l'écran est verrouillé.
- iOS limite à 64 le nombre de notifications locales programmées à l'avance. En phase 2, on programmera donc les prochains jours et on renouvellera la liste à chaque ouverture de l'app.

### 2.3 Les briques techniques (en mots simples)

| Besoin | Outil proposé | Rôle, en clair |
|---|---|---|
| Interface | **React + TypeScript**, construit avec **Vite** | React assemble l'interface en composants réutilisables. TypeScript détecte beaucoup d'erreurs avant même de lancer l'app. |
| Style | CSS avec des « design tokens » (variables de couleur, d'espacement, de typographie) | Garantit la cohérence visuelle sur tous les écrans, et l'inversion gauche/droite pour l'arabe. |
| Animations | Framer Motion (légères, désactivées si l'appareil demande moins d'animations) | Transitions fluides, accessibles. |
| Langues | i18next (FR / AR / EN), attribut `dir="rtl"` pour l'arabe | Un vrai sélecteur de langue. |
| Stockage sur l'appareil | IndexedDB via **Dexie** | Tes données et les contenus téléchargés restent disponibles hors connexion. |
| Hors connexion | Service Worker (Workbox) | L'app s'ouvre même sans Internet. |
| Comptes, base de données, synchronisation | **Supabase** (base PostgreSQL + authentification) | Chaque utilisateur a ses données. Des règles de sécurité au niveau de la base (RLS) empêchent techniquement quiconque de voir les données d'un autre. |
| Horaires de prière, Qibla | Bibliothèque **adhan-js** (calcul local, aucune API) | Les horaires sont calculés sur l'appareil, même hors connexion. Méthodes de calcul configurables (MWL, UOIF, ISNA, Umm al-Qura…). |
| Calendrier hégirien | Calendrier « islamic-umalqura » intégré aux navigateurs, avec ajustement manuel ±1/2 jours | Les dates d'observation lunaire locale peuvent différer d'un jour : on le dit clairement et on permet l'ajustement. |
| Hébergement de l'app web | Cloudflare Pages ou Vercel (offre gratuite) | Met l'app en ligne. |
| Phase 2 | **Capacitor** + plugins notifications locales et audio | Transforme l'app en application iOS. |

**Principe « local d'abord » :** toute action (cocher une prière, compter un dhikr, écrire dans le journal) est enregistrée immédiatement sur l'appareil, puis synchronisée quand Internet est disponible. L'app reste rapide et fonctionne dans le métro ou en avion.

### 2.4 Confidentialité et comptes

- Une seule personne par compte. Toutes les tables personnelles contiennent un identifiant d'utilisateur, et la base **refuse** toute lecture d'une donnée qui n'appartient pas à l'utilisateur connecté. Des tests automatiques le vérifieront.
- Connexion par e-mail (lien magique ou mot de passe). Les clés d'accès Apple (passkeys) sont possibles plus tard.
- **Option à décider :** chiffrer le journal spirituel sur l'appareil avec une phrase secrète, pour que même le serveur ne puisse pas le lire. Contrepartie : si tu oublies la phrase secrète, le journal est perdu définitivement.
- Aucun réseau social, aucun classement, aucune comparaison.
- Architecture prête pour plusieurs comptes indépendants (tes proches) plus tard, sans modification de la structure.

### 2.5 Sauvegardes

- Exportation de toutes tes données dans un fichier (JSON) depuis l'app, à tout moment. C'est ta sauvegarde personnelle, indépendante de tout service.
- L'offre gratuite de Supabase **ne comprend pas** de sauvegarde avec retour dans le temps. Elle **met en pause un projet inactif** pendant une semaine environ. Pour un usage quotidien ce n'est pas gênant, mais il faut le savoir. L'offre payante coûte environ 25 $/mois. Je ne la recommande pas pour démarrer.

---

## 3. Le cœur du projet : la fiabilité des contenus religieux

### 3.1 Structure de données de chaque contenu religieux

Chaque élément (verset, traduction, tafsir, hadith, invocation, nom d'Allah, chapitre d'histoire…) sera stocké avec les champs suivants :

```
id                    identifiant unique
type                  coran | traduction | tafsir | hadith | invocation_coranique |
                      invocation_sunna | dhikr | explication_pedagogique |
                      avis_juridique | recit_historique | contenu_personnel
titre
texte                 reproduit exactement, jamais modifié
langue                ar | fr | en
source                ouvrage ou site (ex. « Tanzil – texte Uthmani »)
reference             référence précise (sourate:verset, recueil + numéro…)
auteur_ou_ouvrage
traducteur            si traduction
authenticite          hadiths uniquement : sahih | hasan | da'if | … + qui l'a jugé
licence               nom de la licence ou de l'autorisation
conditions_licence    ex. « interdiction de modifier, citer la source et la version »
version_source        ex. numéro de version QuranEnc
date_verification
verifie_par
statut_validation     brouillon | source_verifiee | relu | publie | retire
```

**Règle technique :** l'application **n'affiche que** les contenus au statut `publie`. Un test automatique bloque toute publication d'un contenu religieux auquel il manque une source, une référence, une licence ou une date de vérification. Si une information manque (par exemple un contexte de révélation), l'app affiche « Non disponible » et ne la complète pas.

### 3.2 Distinction visuelle des types de contenus

Chaque type aura un marquage discret mais constant :
- **Coran** : texte arabe, avec la référence sourate:verset.
- **Traduction** : nom du traducteur et de l'éditeur toujours visible.
- **Tafsir** : nom de l'ouvrage et de l'auteur.
- **Hadith** : recueil, numéro, degré d'authenticité et qui l'a jugé.
- **Explication pédagogique** : étiquette « Explication pédagogique — ce n'est pas une citation ».
- **Récit historique** : étiquette « Récit historique — fiabilité : … ».
- **Contenu personnel** : dans ton espace privé, jamais mélangé aux sources.

### 3.3 Ce que je ferai et ce que je ne ferai pas

- Je ne rédigerai **jamais** de mémoire un texte arabe, une traduction, un hadith, une référence ou un degré d'authenticité. Ces données seront **importées** depuis des sources identifiées, avec leur licence.
- Les références religieuses citées dans ce document sont des pistes. **Toutes** seront revérifiées sur la source à l'étape 4.
- Pour les **explications pédagogiques** et les **histoires des prophètes**, il faut forcément rédiger un texte de liaison. Je propose :
  1. Chaque paragraphe est rattaché à ses sources (versets, hadiths authentifiés).
  2. Il porte l'étiquette « Explication pédagogique ».
  3. Il reste au statut `brouillon` tant qu'une personne compétente ne l'a pas relu.
  - **Point important :** je recommande qu'une personne qualifiée (imam, enseignant·e en sciences islamiques) relise ces textes avant publication. Je peux préparer un outil de relecture simple pour faciliter ce travail.

---

## 4. Sources religieuses identifiées et licences

> **Méthode :** l'environnement de développement actuel bloque l'accès direct aux sites sources. J'ai donc vérifié par recherche web. Ce qui est marqué **« à confirmer »** sera relu directement sur le site officiel à l'étape 4, avant toute intégration.

### 4.1 Texte du Coran

| Source | Ce qu'on sait | Statut |
|---|---|---|
| **Tanzil** (texte Uthmani) | Licence **Creative Commons Attribution 3.0**, plus des conditions propres : copie **à l'identique uniquement**, interdiction de modifier, obligation de citer « Tanzil Project » avec un lien vers tanzil.net et de reproduire la notice de copyright. | Compatible avec l'app. Texte exact à confirmer sur la page officielle |
| **Quran Foundation (Quran.com)** | API officielle. Nécessite un compte développeur et des identifiants (OAuth2) délivrés par la « Developer Console ». Le secret ne doit jamais être dans l'app : il faut un petit serveur intermédiaire. Conditions d'utilisation à lire dans la console. | Utilisable, après inscription et lecture des conditions |

**Proposition :** texte arabe de **Tanzil**, téléchargé une fois et stocké dans l'app pour le hors connexion. Police coranique : à choisir parmi des polices dont la licence le permet (KFGQPC Uthmanic Script Hafs, Amiri Quran…), **licences à confirmer**.

### 4.2 Traductions

| Source | Contenu | Conditions connues |
|---|---|---|
| **QuranEnc** (Encyclopédie du Noble Coran) | Plusieurs traductions françaises : Hamidullah, Rachid Maach, Montada Islamic Foundation, Noor International… Anglaises également. API gratuite et sans clé (traduction, notes de bas de page, par verset ou par sourate). | Republication autorisée **sans aucune modification**, avec attribution à QuranEnc.com, **mention du numéro de version**, conservation des informations de la traduction, pas de publicité inappropriée. |
| Tanzil (traductions) | Plusieurs traductions | Conditions propres à chaque traduction, souvent non commerciales. **À confirmer** |

**Proposition :** traductions **QuranEnc** (FR et EN), affichées avec le nom du traducteur et la version. Tu pourras choisir ta traduction française préférée dans les réglages.

### 4.3 Tafsir et explications des versets

| Besoin dans ta fiche verset | Source envisagée | Statut |
|---|---|---|
| **Explication simple** | **Al-Mukhtasar fi Tafsir al-Qur'an** (tafsir abrégé du Tafsir Center for Quranic Studies), disponible **en français** sur QuranEnc (clé `french_mokhtasar`), en anglais et en arabe | Excellente piste : c'est un ouvrage reconnu, pas un texte que nous inventerions. Disponibilité via l'API et licence exacte **à confirmer** |
| **Explication approfondie / tafsir reconnus** | Tafsir al-Muyassar (arabe), Ibn Kathir (version anglaise abrégée), al-Sa'di… via Quran Foundation | Disponibilité et droits **à confirmer** pour chacun. Certaines traductions d'Ibn Kathir sont protégées par un éditeur |
| **Contexte de révélation** | Ouvrages d'asbab al-nuzul (ex. al-Wahidi) | **Aucune source librement utilisable identifiée pour l'instant.** Affichage « Non disponible » tant qu'une source autorisée n'est pas trouvée |

### 4.4 Hadiths et invocations

| Source | Ce qu'on sait | Statut |
|---|---|---|
| **HadeethEnc** (Encyclopédie des hadiths traduits) | API et téléchargements gratuits (Excel, CSV, SQLite). Le **français** est disponible. Conditions : aucune modification, ajout ou suppression, et citer clairement l'éditeur et la source (HadeethEnc.com). | Très bonne source pour les hadiths avec explication. La présence systématique du degré d'authenticité dans l'API est **à confirmer** |
| **Sunnah.com** | API sur demande de clé. Reproduction de hadiths ou de sélections autorisée à des fins d'enseignement | Source de **vérification croisée** (recueil + numéro) |
| **Hisn al-Muslim** (La citadelle du musulman, Sa'id al-Qahtani) | Aucune licence publique ni API officielle trouvée. Plusieurs éditeurs revendiquent des droits | **À ne pas copier sans autorisation écrite.** Construire la bibliothèque à partir des sources primaires (Coran + hadiths authentifiés via HadeethEnc / Sunnah.com) |

**Conséquence pour la grande bibliothèque des invocations (12 bis) :** elle sera construite pièce par pièce. Chaque invocation sera reliée à son verset ou à son hadith source, avec son degré d'authenticité. Comme tu le demandes, **une bibliothèque plus petite mais vérifiée** sera publiée d'abord, puis enrichie progressivement.

### 4.5 Les 99 noms d'Allah

Point de rigueur à connaître dès maintenant : le hadith qui dit qu'Allah a 99 noms est rapporté dans les deux Sahih. En revanche, **la liste énumérée** des noms provient d'une autre version, dont l'authenticité de l'énumération est discutée par les savants (beaucoup considèrent qu'elle a été ajoutée par un narrateur). D'autres listes ont été proposées, établies à partir du Coran et de la Sunna.

**Proposition :** l'app l'indiquera clairement, citera la liste retenue avec sa source, et rattachera chaque nom à ses occurrences dans le Coran. _Les références exactes seront vérifiées à l'étape 4._

### 4.6 Audio

| Usage | Pistes | Statut |
|---|---|---|
| Récitation du Coran par verset (plusieurs récitateurs, répétition) | Quran Foundation (récitations), EveryAyah, mp3quran | Les droits appartiennent aux producteurs des enregistrements. **Aucune licence claire trouvée** pour EveryAyah et mp3quran. Quran Foundation reste à lire. **À confirmer avant intégration** |
| Prononciation des invocations et des noms | Aucune source autorisée identifiée | « Audio non disponible » en attendant. **Pas de voix de synthèse en arabe pour des textes religieux** (risque d'erreurs de prononciation, risque de confusion avec une récitation) |
| Narration des histoires des prophètes (français) | Voix de synthèse de qualité, toujours étiquetée « Narration pédagogique — voix de synthèse » | Choix à faire (voir questions, §8) |

### 4.7 Horaires de prière

- Bibliothèque **adhan-js** (open source). Licence **à confirmer** (je pense qu'elle est sous licence MIT, donc libre).
- Calcul local : aucune donnée de localisation n'est envoyée à un serveur.

---

## 5. Fonctionnalités qui nécessitent un service externe

| Fonctionnalité | Service | Coût |
|---|---|---|
| Comptes + synchronisation | Supabase | Gratuit pour démarrer |
| Notifications push (phase 1) | Supabase (fonction programmée) + Web Push | Gratuit |
| Notifications locales fiables (phase 2) | App iOS via Capacitor | 99 $/an (Apple Developer) |
| Hébergement web | Cloudflare Pages / Vercel | Gratuit |
| Traductions et tafsirs | QuranEnc / Quran Foundation | Gratuit, sous conditions |
| Narration audio de qualité (optionnelle) | Service de synthèse vocale | Gratuit (voix du navigateur, qualité variable) ou payant selon le fournisseur |
| Récitations audio | Selon les autorisations obtenues | Gratuit en principe |

Tout le reste fonctionne **sans service externe** : horaires de prière, Qibla, calendrier, compteurs de dhikr, défis, objectifs, journal.

---

## 6. Risques et contraintes

| Risque | Gravité | Comment on le gère |
|---|---|---|
| **Volume de contenus à vérifier** (25 prophètes, centaines d'invocations, 99 noms, bibliothèque pédagogique) | Élevée | Publication progressive. Aucun contenu publié sans source. Relecture humaine recommandée pour les textes pédagogiques |
| Licences « sans modification » (QuranEnc, HadeethEnc, Tanzil) | Moyenne | Textes affichés exactement tels quels, avec l'attribution et la version. Ce n'est pas bloquant |
| Hisn al-Muslim protégé | Moyenne | Reconstitution à partir des sources primaires |
| Audio des invocations introuvable légalement | Moyenne | « Non disponible » plutôt qu'un audio douteux |
| Notifications iOS en PWA limitées | Moyenne | Expliqué dans l'app. Solution complète en phase 2 (native) |
| Boussole Qibla sur le web imprécise sur certains appareils | Faible | Affichage de l'angle et de la carte, avec avertissement de précision |
| Pause des projets Supabase gratuits inactifs | Faible | Usage quotidien + export de sauvegarde |
| Date hégirienne différente de l'observation locale | Faible | Ajustement manuel ±1/2 jours, et explication |
| Accès réseau de l'environnement de développement | Faible | Pour télécharger les données (Tanzil, QuranEnc, HadeethEnc), il faudra autoriser ces sites dans l'environnement. Je te le demanderai à l'étape 4 |

---

## 7. Plan de réalisation

Chaque étape se termine par une démonstration et un bilan : ce qui marche, ce qui reste.

### Étape 2 — Design (fondations visuelles)
1. Initialisation du projet (React, TypeScript, Vite, PWA, i18n, tests).
2. Système visuel : palette crème / beige / blanc cassé / rose poudré / doré discret, typographies (latin + arabe), espacements, motif géométrique très discret.
3. Composants réutilisables : cartes, boutons, onglets, barres de progression fines, fiches, lecteur audio, en-têtes, modales.
4. Navigation : barre d'onglets sur iPhone, barre latérale sur iPad et ordinateur, en miroir pour l'arabe.
5. Dashboard avec données **de démonstration clairement marquées** (aucun faux contenu religieux : les emplacements du verset et du rappel resteront vides avec la mention « contenu à venir » jusqu'à l'étape 4).
6. Captures d'écran sur iPhone, iPad et ordinateur, en clair et en arabe (RTL).

### Étape 3 — Fonctionnalités (avec sauvegarde réelle)
Ordre proposé, du plus autonome au plus dépendant des contenus :
1. Stockage local + comptes + synchronisation (Supabase, règles de sécurité testées).
2. Horaires de prière, localisation, méthodes de calcul, suivi des prières, Qibla.
3. Mes défis (statuts, dates, pause, reprise, fiche détaillée), sans système culpabilisant.
4. Objectifs de la semaine (renouvellement hebdomadaire, historique conservé).
5. Compteurs de dhikr (personnalisés, objectifs, historique, statistiques).
6. Espace personnel (journal, gratitudes, intentions, notes, douas personnelles séparées).
7. Lecteur du Coran (navigation, recherche, signets, favoris, notes, historique, reprise).
8. Calendrier hégirien + espace Ramadan activable.
9. Notifications (configurables une par une), bilan hebdomadaire bienveillant.
10. Export / import de sauvegarde.

### Étape 4 — Données et contenus vérifiés
1. Lecture directe et archivage des licences de chaque source (copie datée dans le dépôt).
2. Import : texte coranique (Tanzil), traductions FR/EN (QuranEnc), Al-Mukhtasar FR/EN/AR, hadiths (HadeethEnc).
3. Fiches verset complètes, avec « Non disponible » là où aucune source n'existe.
4. Bibliothèque d'invocations et adhkar, construite à partir des sources primaires et publiée par lots vérifiés.
5. 99 noms d'Allah, challenge 3 noms/semaine, quiz.
6. Histoires des prophètes : structure par chapitres, références coraniques et hadiths, textes pédagogiques en brouillon jusqu'à relecture.
7. Bibliothèque « Apprendre l'islam », « Apprendre à prier » (avec divergences entre écoles sourcées), « Apprendre l'arabe ».
8. Audio : récitations autorisées, narration étiquetée.

### Étape 5 — Tests
- Tests automatiques de la logique (défis, semaines, compteurs, horaires).
- Tests de l'interface sur iPhone, iPad et ordinateur (Playwright).
- Tests de sécurité : un utilisateur ne peut jamais lire les données d'un autre.
- Validation automatique des contenus (aucun contenu publié sans source, licence ni date).
- Tests hors connexion, accessibilité (contrastes, lecteur d'écran, taille de texte), performance.
- Vérification réelle des notifications sur ton iPhone.

### Étape 6 — Finalisation
Corrections, performance, mise en ligne de la PWA, guide d'installation sur iPhone. Si tu le souhaites, préparation de la version native iOS (phase 2).

---

## 8. Décisions à prendre avant de commencer l'étape 2

1. **Architecture :** valides-tu l'option B (PWA d'abord, puis app iOS native avec le même code) ?
2. **Supabase (gratuit) pour les comptes et la synchronisation :** d'accord pour créer un compte le moment venu (je te guiderai) ? Autre possibilité : tout garder uniquement sur l'appareil au début, sans synchronisation.
3. **Compte Apple Developer (99 $/an) :** pas nécessaire maintenant. Envisages-tu de le prendre plus tard pour les notifications fiables ?
4. **Narration des histoires :** voix de synthèse du navigateur (gratuite, qualité variable selon l'appareil) ou service payant de meilleure qualité ? Dans les deux cas, elle sera étiquetée « voix de synthèse ».
5. **Chiffrement du journal par phrase secrète :** oui ou non (avec le risque de perte en cas d'oubli) ?
6. **Relecture religieuse :** as-tu une personne de confiance qualifiée qui pourrait relire les textes pédagogiques (histoires, explications) ? Sinon, ces contenus resteront limités aux citations sourcées.
7. **Traduction française préférée du Coran** parmi celles de QuranEnc (Hamidullah, Rachid Maach, Montada…) ? Elle pourra être changée dans les réglages.
8. **Méthode de calcul des prières** et ville principale (par exemple UOIF ou Grande Mosquée de Paris pour la France) ?

---

## 9. Sources consultées pour cet audit

- Licence du texte Tanzil (notice reproduite) : [tanzil.net – crédits](https://tanzil.net/docs/_export/raw/credits), [Tanzil project](https://www.tanzil.net/docs/tanzil_project), [jeu de données Hugging Face citant CC BY 3.0](https://huggingface.co/datasets/quranlab/quran), [page d'attribution HarfNexus](https://harfnexus.pages.dev/attribution)
- QuranEnc : [API (FR)](https://quranenc.com/fr/home/api), [Al-Mukhtasar en français](https://quranenc.com/en/browse/french_mokhtasar/12/2), [Hamidullah](https://quranenc.com/de/browse/french_hameedullah/1), [Rachid Maach](https://quranenc.com/en/browse/french_rashid/12-1), [Montada](https://quranenc.com/ha/browse/french_montada/2-1)
- Quran Foundation : [Quickstart OAuth2](https://api-docs.quran.foundation/docs/quickstart/), [Content APIs](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/content-apis/), [Authentification manuelle](https://api-docs.quran.foundation/docs/quickstart/manual-authentication/)
- HadeethEnc : [documentation API (Postman)](https://documenter.getpostman.com/view/5211979/TVev3j7q), [README ngx-hadeethenc-api](https://unpkg.com/@wursha/ngx-hadeethenc-api@0.0.4/README.md), [site](https://hadeethenc.com/ms/home)
- Sunnah.com : [à propos](https://SUNNAH.COM/about)
- Hisn al-Muslim : [app officielle revendiquée](https://apps.apple.com/app/id1439791907), [autres apps](https://apps.apple.com/kz/app/hisn-ul-muslim/id1231527592)
- Audio : [conditions alquran.cloud](https://alquran.cloud/terms-and-conditions), [FAQ Tanzil](https://www.tanzil.net/docs/faq), [question de licence sur les récitations](https://community.islamic.network/d/231-clarification-on-licensing-and-usage-rights-for-quran-recitation-api)
- Notifications iOS : [WebKit – Web Push sur iOS/iPadOS](https://webkit.org/?p=13878), [forum Apple – notifications en arrière-plan des PWA](https://developer.apple.com/forums/thread/735402), [MagicBell – limites des PWA sur iOS](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)
