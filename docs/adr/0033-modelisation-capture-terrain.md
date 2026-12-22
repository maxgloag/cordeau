# 0033 — Modélisation de la capture terrain (Phase 7)

- **Status** : Accepted
- **Date** : 2026-12-22
- **Deciders** : Maxime
- **Contrôle** : non contrôlé (la fixture de calcul des mesures le deviendra, voir §5)
- **Lié à** : [ADR 0015](0015-modele-chantier-lots-taches-mesures.md) (modèle socle, amendé ici), [ADR 0024](0024-affinements-modelisation-lot-tache-phase-6.md) (Lot / Tâche), [ADR 0012](0012-offline-first-query-pattern.md) (hors ligne), [ADR 0016](0016-positionnement-v1-outil-de-suivi.md) (données personnelles)

## Context

La Phase 7 ajoute `Materiau`, `Mesure` et `Pointage`, et rattache les photos à un lot, une tâche ou une mesure. L'ADR 0015 en a fixé les grandes lignes et laisse cinq points ouverts, coûteux à changer une fois des données en production :

1. Un chantier sans lot est valide, mais toute capture exige un lot.
2. Le « réel » d'un lot est une valeur saisie ; mesures et pointages en donnent une seconde.
3. Rien ne dit combien de chronos peuvent tourner à la fois.
4. `Mesure.photoId` limite une mesure à une photo. De plus, l'API attribue elle-même l'identifiant d'une photo à la fin de l'envoi : hors ligne, la mesure ne pourrait pas partir avant l'image.
5. Le calcul d'une mesure se fait sur l'API (PHP), le web et le mobile (TypeScript), sans règle d'arrondi commune.

Contrainte commune : sur le mobile, une réponse 4xx fait abandonner l'entrée en attente (`apps/mobile/db/outbox.ts`). Un refus du serveur peut donc faire perdre une saisie de terrain.

## Decision

### 1. Capture sans lot : un vrai lot « Travaux »

À la première capture sur un chantier sans lot, le client crée un lot ordinaire : nom « Travaux », mode `TEMPS`, renommable et modifiable. Il part dans l'outbox avant la capture. `lotId` reste obligatoire sur `Materiau`, `Mesure` et `Pointage`. Une photo prise sur le chantier, hors d'un lot, n'en crée pas : elle reste liée au chantier seul.

Écarté : un `lotId` facultatif, qui dédouble chaque écran, chaque total et le futur devis.

### 2. Réel : valeur saisie, total capté à côté

`Lot.reel` reste la valeur de référence. L'écran affiche à côté le total capté et un bouton pour le reprendre. Ce total est calculé à la lecture, jamais stocké :

| Mode du lot | Total capté                                 | Bouton |
| ----------- | ------------------------------------------- | ------ |
| `TEMPS`     | heures des pointages terminés               | oui    |
| `SURFACE`   | m² des mesures de type `SURFACE`            | oui    |
| `FORFAIT`   | heures, pour information (le réel est en €) | non    |

Écarté : un réel calculé d'office, qu'un chrono oublié fausserait sans que l'artisan le voie.

### 3. Un seul chrono ouvert par artisan, règle portée par le téléphone

Démarrer un chrono termine le précédent : sa `fin` prend la valeur du nouveau `debut`. Le téléphone applique la règle sur sa base locale. Le serveur accepte plusieurs pointages ouverts et les chevauchements (deux appareils, resynchronisation tardive) : les refuser ferait abandonner l'entrée, donc perdre des heures.

Le serveur refuse seulement une `fin` antérieure au `debut`. Le téléphone fait le même contrôle avant d'enregistrer, au cas où son horloge aurait changé.

### 4. Le lien est porté par la photo

`Photo` reçoit `mesureId`, facultatif, à côté de `lotId` et `tacheId`. `Mesure.photoId`, `attacherPhoto()` et `detacherPhoto()` de l'ADR 0015 ne seront pas créés. Une mesure peut donc avoir plusieurs photos, et part sans attendre l'image.

- **Cohérence** : la mesure ou la tâche citée appartient au lot cité, et le lot au chantier de la photo.
- **Hors ligne** : l'envoi d'une photo attend que sa mesure, sa tâche et son lot soient synchronisés.
- **Suppression** : supprimer une mesure, une tâche ou un lot ne supprime pas la photo. Elle reste sur le chantier et le lien passe à nul (clé étrangère `ON DELETE SET NULL`, avec un index sur chaque lien, que [PostgreSQL ne crée pas seul](https://www.postgresql.org/docs/18/ddl-constraints.html)).

### 5. Arrondi des mesures : une seule fois, à la fin

| Type             | Unité | Décimales du résultat | Plus petite valeur acceptée |
| ---------------- | ----- | --------------------- | --------------------------- |
| `LONGUEUR`       | m     | 2                     | 0,01                        |
| `SURFACE`        | m²    | 2                     | 0,01                        |
| `VOLUME`         | m³    | 3                     | 0,001 (un litre)            |
| `QUANTITE_LIBRE` | libre | 2                     | 0,01                        |

- **Dimensions** : en mètres, 3 décimales au plus (le millimètre), strictement positives. Au-delà de 3 décimales, la saisie est refusée.
- **Calcul** : en nombres entiers de millimètres, puis un seul arrondi du résultat, la moitié vers le haut (1,005 m² → 1,01 m² ; 0,0125 m³ → 0,013 m³).
- **Bornes** : elles portent sur le résultat **arrondi**. S'il vaut 0, la mesure est refusée ; il vaut 100 000 au plus, quelle que soit l'unité, comme `Surface` aujourd'hui.
- **Totaux** : somme des valeurs arrondies, par unité, donc au millième pour les m³ et au centième ailleurs. Le total est ainsi toujours la somme des lignes affichées.
- **`QUANTITE_LIBRE`** : ni dimension ni calcul. La valeur est saisie ; au-delà de 2 décimales, elle est refusée, pas arrondie.
- **Stockage** : la valeur d'une mesure est en `NUMERIC(12, 3)`. Les colonnes du `Lot` restent en `NUMERIC(12, 2)` : aucun volume n'y est repris (§2).

Pourquoi le millième pour les volumes : au centième, un plot de 30 cm de côté (0,027 m³) deviendrait 0,03 m³, et tout volume sous 5 litres serait refusé. Le centième suffit aux longueurs et aux surfaces d'un devis.

Pourquoi des entiers : deux plateformes pourraient sinon afficher deux valeurs. Pour 1,005 × 1, `round()` en PHP donne 1,01 et le `Math.round` usuel en JavaScript donne 1. Avec ces bornes, un résultat valide ne dépasse pas 10¹⁴ mm³, sous la limite des entiers exacts de [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER) (environ 9 × 10¹⁵) et de [PHP en 64 bits](https://www.php.net/manual/en/language.types.integer.php) (environ 9 × 10¹⁸).

L'API recalcule toujours la valeur et ne fait pas confiance à celle du client. Une fixture `packages/shared/conformite/mesure.calcul.json` est jouée par les trois plateformes ; son format gagne une valeur attendue, car il ne connaît aujourd'hui que valide ou non.

Les durées ne sont pas arrondies : `debut` et `fin` sont stockés à la seconde. Seul le total en heures repris dans `reel` est arrondi au centième.

### 6. Niveau de structure de chaque entité

Toutes restent dans le contexte Chantier : entité de domaine immuable, entité Doctrine séparée, port, et cas d'usage qui passent par `AccesProprietaire`, comme `Tache` ([ADR 0024](0024-affinements-modelisation-lot-tache-phase-6.md), amendement du 2026-10-16).

| Entité     | Niveau    | Ce qu'elle porte                                                                                 |
| ---------- | --------- | ------------------------------------------------------------------------------------------------ |
| `Mesure`   | rigoureux | `calculer()`, invariants par type, VO `Longueur`, `Surface`, `Volume` dans `Shared/ValueObject/` |
| `Materiau` | léger     | `marquerUtilise()`, `corrigerQuantite()` ; quantité positive à 2 décimales ; pas de VO           |
| `Pointage` | léger     | `terminer()`, `corrigerPlage()` ; `fin` ≥ `debut` ; pas de VO                                    |
| `Photo`    | inchangé  | CRUD léger ([ADR 0010](0010-crud-leger-pattern-reference.md)), un champ facultatif de plus       |

### 7. Rappel de chrono oublié

Une notification **locale** (`expo-notifications`), 12 h après le démarrage, annulée à l'arrêt ; ticket isolé en fin de phase, sans jeton push, ni réglage, ni permission d'alarme exacte (l'heure peut glisser un peu).

## Implications sécurité

- **Surface d'attaque** : nouvelles routes sous `/lots/{id}`, et trois identifiants acceptés à la confirmation d'une photo (`lotId`, `tacheId`, `mesureId`). Chacun est contrôlé côté serveur : bon propriétaire, et cohérent avec le chantier. Un élément d'un autre artisan répond comme un élément absent. Chaque route a son test avec un second artisan.
- **Secrets** : aucun nouveau.
- **Données personnelles** : les pointages décrivent les horaires de travail de l'artisan ; les photos et les textes libres (nom d'une mesure, note, imprévu) peuvent concerner son client ou son domicile. Bases légales et durée de conservation : celles de l'ADR 0016, qui prévoit déjà mesures et pointages dans l'export. L'export et la suppression de compte devront couvrir ces entités.
- **Limite** : un pointage est celui du titulaire du compte. Suivre les heures d'un salarié est un autre traitement, qui demanderait un nouvel ADR.
- **Points de fuite** : aucun nouveau service. Le rappel est programmé sur le téléphone ; son texte ne cite ni client ni adresse, car il s'affiche sur l'écran verrouillé.

## Consequences

**Bénéfices**

- Une seule forme de données : toute capture a un lot, donc un seul chemin pour les écrans, les totaux et le devis de la Phase 8.
- Une mesure a la même valeur sur les trois plateformes.
- Une saisie de terrain n'est jamais refusée pour un conflit de chronos.

**Coûts et risques**

- **Deux lots « Travaux »** si deux appareils captent hors ligne sur le même chantier. Rien n'est perdu ; l'artisan renomme ou supprime.
- **Heures comptées deux fois** en cas de chevauchement entre deux appareils. Le total est affiché, pas imposé (§2).
- **Abandon en chaîne** : si l'envoi d'un lot est abandonné, ses captures le sont aussi. Le ticket de synchronisation doit rendre ces abandons visibles et relançables.
- **Revenir en arrière** : peu coûteux pour les §2, 3 et 7. Le §4 et le §5 deviennent coûteux dès qu'il y a des données en production (migration, contrat de l'API, base du téléphone, valeurs déjà arrondies).
