# Architecture Decision Records

> Une trace écrite et datée de chaque décision technique structurante. Chaque ADR explique le **contexte**, la **décision** et ses **conséquences** (positives et négatives).

## Format

Chaque ADR est un fichier markdown nommé `NNNN-titre-court.md`. Structure type :

```markdown
# NNNN — Titre

- **Status** : Proposed | Accepted | Accepted (amendé le YYYY-MM-DD) | Superseded by ADR-XXXX | Informational | Rejected
- **Date** : YYYY-MM-DD
- **Deciders** : Maxime
- **Contrôle** : <fichier, test ou job CI qui applique la décision> | non contrôlé

## Context

Pourquoi on se pose la question, quelles contraintes, quelles options.

## Decision

La décision retenue, énoncée clairement.

## Consequences

Bénéfices attendus, coûts, trade-offs, risques résiduels.

## Amendements

- YYYY-MM-DD — ce qui n'est plus vrai, et ce qui l'est aujourd'hui.
```

La ligne **Contrôle** et la section **Amendements** sont facultatives.

### Statuts

- **Proposed** : en attente de la décision du fondateur.
- **Accepted** : décidé et appliqué.
- **Accepted (amendé le …)** : décidé ; une partie de l'énoncé a dérivé et une note datée en bas le dit.
- **Superseded by ADR-XXXX** : la décision elle-même a changé ; l'ADR qui la remplace est cité.
- **Informational** : trace d'outillage ou de diagnostic, sans décision à faire respecter ; la configuration est la vérité.
- **Rejected** : examiné et écarté, conservé pour mémoire.

### Un ADR se corrige sans s'effacer

L'énoncé d'origine reste, daté. Quand une affirmation cesse d'être vraie, on ajoute une ligne à **Amendements** et on passe le statut en `Accepted (amendé le …)`. Quand c'est la décision qui change, on écrit un nouvel ADR et l'ancien passe en `Superseded`.

### Un contrôle vaut mieux qu'un texte

Si la décision peut être vérifiée par une machine (test, job CI, Deptrac, script), l'ADR cite ce contrôle sur la ligne **Contrôle**, et `scripts/check-docs.sh` vérifie que le fichier cité existe. Sans contrôle, l'ADR le dit (`non contrôlé`) : le lecteur sait qu'il lit une intention.

## Quand écrire un ADR

La règle vit dans le [CLAUDE.md](../../CLAUDE.md#adrs) (décision coûteuse à défaire, service ou secret externe, arbitrage du fondateur) ; elle n'est pas recopiée ici.

## Index

| #                                                          | Titre                                                                       | Status                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------- |
| [0001](0001-stack-technique.md)                            | Stack technique globale                                                     | Accepted                        |
| [0002](0002-architecture-hexagonale.md)                    | Architecture hexagonale pragmatique                                         | Accepted                        |
| [0003](0003-tokens-opaques-mobile.md)                      | Tokens opaques plutôt que JWT pour l'API mobile                             | Accepted                        |
| [0004](0004-cloudflare-r2-stockage.md)                     | Cloudflare R2 pour le stockage des photos                                   | Accepted                        |
| [0005](0005-offline-first-sqlite-drizzle.md)               | Offline-first sur mobile (SQLite + Drizzle + Outbox)                        | Accepted                        |
| [0006](0006-vitest-browser-mode.md)                        | Vitest Browser Mode + Playwright pour les tests UI React                    | Accepted                        |
| [0007](0007-pattern-container-view.md)                     | Pattern container / view pour la testabilité React                          | Accepted                        |
| [0008](0008-trajectoire-hebergement.md)                    | Trajectoire d'hébergement (Fly.io + Neon → Scaleway/Clever Cloud)           | Accepted                        |
| [0009](0009-serena-mcp-outillage-semantique.md)            | Adoption de Serena (MCP) pour l'outillage sémantique                        | Informational                   |
| [0010](0010-crud-leger-pattern-reference.md)               | CRUD léger : pattern de référence (Client)                                  | Accepted                        |
| [0011](0011-clientref-value-object-denormalise.md)         | ClientRef : value object dénormalisé sur Chantier                           | Accepted                        |
| [0012](0012-offline-first-query-pattern.md)                | Pattern offline-first : queryFn hybride SQLite/API + useOfflineMutation     | Accepted                        |
| [0013](0013-oauth-google-auto-link.md)                     | OAuth Google : table `oauth_account` séparée + auto-link par email vérifié  | Accepted                        |
| [0014](0014-naming-conventions-fr-en.md)                   | Conventions de nommage FR / EN dans le code                                 | Accepted                        |
| [0015](0015-modele-chantier-lots-taches-mesures.md)        | Modèle Chantier → Lots → Tâches → Mesures / Matériaux                       | Accepted (amendé le 2026-12-22) |
| [0016](0016-positionnement-v1-outil-de-suivi.md)           | Positionnement V1 « outil de suivi », AR et PDP différés V2                 | Accepted                        |
| [0017](0017-differer-ia-validation-manuelle.md)            | Différer l'IA : validation manuelle V1, magie V1.2+                         | Accepted                        |
| [0018](0018-documentation-architecture-as-code.md)         | Documentation d'architecture as-code (C4 + Mermaid) et enforcement          | Accepted                        |
| [0019](0019-durcissement-ci-cd.md)                         | Durcissement de la chaîne CI/CD                                             | Accepted                        |
| [0021](0021-acces-restreint-beta.md)                       | Accès restreint en bêta privée (kill-switch d'inscription réversible)       | Accepted                        |
| [0022](0022-monorepo-pnpm-hoisting-metro.md)               | Hoisting pnpm pour le toolchain Metro (monorepo)                            | Informational                   |
| [0023](0023-traitement-image-imagick-heic.md)              | Traitement d'images serveur via Imagick (HEIC) pour les vignettes           | Accepted                        |
| [0024](0024-affinements-modelisation-lot-tache-phase-6.md) | Affinements de modélisation Lot / Tâche (Phase 6)                           | Accepted (amendé le 2026-10-16) |
| [0025](0025-reviewer-claude-auto-merge.md)                 | Reviewer Claude automatisé et auto-merge des PR                             | Accepted (amendé le 2026-12-15) |
| [0026](0026-tokens-web-xss-csp.md)                         | Exposition XSS des tokens web : CSP d'abord, cookie HttpOnly sous condition | Accepted                        |
| [0027](0027-rate-limiting-login.md)                        | Rate limiting du login : limiteur par compte, appelé depuis le contrôleur   | Accepted                        |
| [0028](0028-sentry-api.md)                                 | Remontée des erreurs de l'API vers Sentry, avec filtrage des données        | Accepted                        |
| [0029](0029-worker-messenger-prod.md)                      | Un process worker Fly consomme la file Messenger en production              | Accepted                        |
| [0030](0030-schemathesis-contrat-api.md)                   | Schemathesis contre l'image de production, en observation                   | Accepted                        |
| [0031](0031-invariants-dans-des-vo-meme-en-mode-leger.md)  | Les invariants vivent dans des value objects, y compris en mode léger       | Rejected                        |
| [0032](0032-fusion-par-le-fondateur.md)                    | Fusion des PR par le fondateur : retrait de l'auto-merge de l'ADR 0025      | Accepted                        |
| [0033](0033-modelisation-capture-terrain.md)               | Modélisation de la capture terrain (Phase 7)                                | Accepted                        |
