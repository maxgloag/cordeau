# ADR 0032 — Fusion des PR par le fondateur : retrait de l'auto-merge de l'ADR 0025

- **Status** : Accepted (amendé le 2026-12-22)
- **Date** : 2026-12-15
- **Deciders** : Maxime
- **Contrôle** : non contrôlé (workflow de revue supprimé, voir Amendements)
- **Lié à** : [ADR 0025](0025-reviewer-claude-auto-merge.md) (reviewer Claude et auto-merge), [ADR 0019](0019-durcissement-ci-cd.md) (durcissement CI/CD), issue #254

## Context

L'[ADR 0025](0025-reviewer-claude-auto-merge.md) a mis en place deux choses liées : la relecture de chaque PR par Claude, et un auto-merge GitHub activé par le workflow avec un jeton personnel fine-grained (`AUTOMERGE_TOKEN`), pour que le fondateur n'ait pas à fusionner à la main. Les conditions ont changé :

- **Volume** : environ une PR par mois depuis fin novembre. Fusionner à la main coûte quelques secondes ; l'automatisation ne rend plus de service à cette cadence.
- **Secret à droits d'écriture** : l'auto-merge exige un jeton avec `Contents: write` et `Pull requests: write`, au nom du fondateur, sur un dépôt public. C'est la surface d'attaque la plus sensible de l'ADR 0025, pour un gain devenu faible.
- **Panne** : le workflow `PR Review` finit en `startup_failure` depuis le 14 décembre 2026 (#254), donc ni relecture ni auto-merge ne fonctionnent, et chaque PR est déjà fusionnée à la main.

## Decision

- **Le fondateur fusionne.** Claude ne fusionne jamais (règle inchangée) et le workflow non plus.
- **Le workflow `pr-review.yml` ne fait plus d'auto-merge** : l'étape `Enable auto-merge` et l'usage de `secrets.AUTOMERGE_TOKEN` sont supprimés. Il garde la relecture, le verdict structuré, l'approbation par `GITHUB_TOKEN` si le verdict est `approve`, le commentaire et le label `needs-human`, ainsi que la garde déterministe sur la racine de confiance.
- **Le secret `AUTOMERGE_TOKEN` est supprimé du dépôt et le jeton GitHub associé est révoqué** (étapes du fondateur, hors dépôt).
- **Circuit de fusion** : verdict `approve` → l'approbation du workflow satisfait la protection de `main`, le fondateur fusionne avec `gh pr merge <n> --squash` une fois `ci / pass` verte. Verdict `needs_human` (ou PR touchant la racine de confiance) → `gh pr merge <n> --admin --squash` après sa propre relecture.

Cet ADR remplace uniquement la partie auto-merge de l'ADR 0025 (point 4 de sa Decision, section « Pourquoi un PAT pour l'auto-merge », secret `AUTOMERGE_TOKEN`). Le reste de l'ADR 0025 reste en vigueur.

Option écartée : réparer l'auto-merge au lieu de le retirer (#254) et garder le jeton. Le gain est faible à ce volume, et le jeton reste exposé tant que l'automatisation existe.

## Implications sécurité

Décision touchant secrets, permissions et workflows CI → section obligatoire.

- **Surface d'attaque** : réduite. Le workflow n'a plus aucun moyen de fusionner ni de pousser sur `main` ; un faux `approve` ne mène plus seul en production, le fondateur fusionne. Le déploiement, déclenché par le `push` sur `main`, redevient la conséquence d'un merge humain.
- **Secrets** : `AUTOMERGE_TOKEN` (PAT à droits d'écriture) est retiré ; `CLAUDE_CODE_OAUTH_TOKEN` reste, exposé au seul job de revue. Tant que le secret n'est pas supprimé et le jeton révoqué, il reste valide sans être utilisé : à faire sans attendre la fusion de la PR.
- **Données personnelles** : inchangé (le reviewer envoie le diff à l'API Anthropic, cf ADR 0025).
- **Points de fuite** : aucun nouveau. Les réglages « Allow auto-merge » du dépôt et « 1 approbation requise » sur `main` ne sont plus nécessaires pour le circuit ; les garder ou non est un choix du fondateur.

## Consequences

**Positives**

- Plus de jeton d'écriture en secret, un point sensible de moins.
- Moins de pièces mobiles dans le workflow ; une panne de `PR Review` ne bloque plus que la relecture, plus la fusion.

**Négatives / à surveiller**

- Chaque PR attend le fondateur pour être fusionnée, même quand le verdict est `approve`. Acceptable au volume actuel ; à reconsidérer si le rythme des PR remonte nettement.
- Le workflow, en panne (#254), n'approuve plus rien tant qu'il n'est pas réparé : les PR se fusionnent alors avec `--admin`.
- Deux actions hors dépôt, non versionnables : supprimer `AUTOMERGE_TOKEN` des secrets du dépôt et révoquer le jeton associé.

## Amendements

- 2026-12-22 — La revue automatique est abandonnée depuis le 2026-12-15, et le workflow `PR Review` (`pr-review.yml`) est supprimé. Cause (#254) : GitHub restreint désormais par défaut `pull_request_target` sur les dépôts publics, donc le workflow ne démarre plus. Le fondateur a écarté les deux réparations : ouvrir une exception par une Actions policy, ou passer à `pull_request`. Ne sont donc plus vrais : la relecture, le verdict, l'approbation par `GITHUB_TOKEN` et le label `needs-human` posé par le workflow. Reste vrai : le fondateur fusionne, Claude jamais. Toutes les PR se fusionnent avec `gh pr merge <n> --admin --squash`, une fois `ci / pass` verte et après relecture par le fondateur, car plus rien ne donne l'approbation exigée par la protection de `main`. Côté sécurité, `CLAUDE_CODE_OAUTH_TOKEN` ne sert plus à aucun workflow : à supprimer des secrets du dépôt par le fondateur, comme `AUTOMERGE_TOKEN`.
