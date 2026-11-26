# M12B — Redesign UI/UX contrôlé : rapport

> Thoughtcraft — « Give shape to ideas, whatever they may be, with complete freedom. »

## Verdict pour M12C : **prêt sous conditions**

Le redesign est implémenté dans le vrai plugin, validé dans un Obsidian réel
(Linux), sans toucher au cœur ni aux données. Deux conditions avant de le
considérer acceptable :

1. **Régression de performance** sur la création en masse (m10 et m11-fresh
   échouent sur un délai de 8 s : 8,6–9,5 s contre 7,9 s à la baseline). Les
   interactions mesurées (recherche, filtres de fils, réinitialisation, redémarrage)
   sont inchangées. Décision attendue : budget accepté ou correctif (VALIDATION §3).
2. **Recette humaine** de Daniel (le redesign n'a pas été vu par un humain dans
   Obsidian) et audit Codex. Windows, macOS et mobile non testés.

Le P0 (perte de disposition Brainstorm) reste un **blocage avant bêta**, inchangé.

## Compte rendu (§34)

1. **Commit de référence initial** : `16a577d` + patch `7f72c71` + rapports `ff23a7a`.
2. **Branche** : `claude/project-thread-qumilg` (poussée, non fusionnée).
3. **Commits** : `919cec2` (fondations et vues), `6f96ef0` (corrections, docs,
   captures), puis le commit final de validation et livrables.
4. **Dix modifications préexistantes** : préservées, vérifiées une à une (HANDOFF).
5. **Vues redesignées** : barre commune, Inbox, Capture, Card (Focus), Brainstorm,
   Story (Overview, collections, Plot avec métier des fils), réglages, guide ;
   dialogues harmonisés par les jetons seulement.
6. **Différences avec la maquette** : pas d'Inter, accent du coffre, pas de barre
   flottante sur le canevas, « Unplaced » conservé, gestionnaires de types et de
   Workspaces seulement harmonisés, aucune donnée inventée (DESIGN-IMPLEMENTATION,
   FUNCTIONAL-MAPPING).
7. **Fonctionnalités préservées** : toutes ; deux libellés renommés
   (« Explore around »).
8. **Reportées** : 22 entrées (DEFERRED-FEATURES).
9. **Fichiers sensibles** : `src/main.ts`, 3 lignes (Capture dans Brainstorm et
   Story, libellé du ruban). Domaine, application, infrastructure, formats : aucun
   changement (PROTECTED-ZONES-CHECK).
10. **Build, typecheck, lint, tests** : OK, OK, OK, 469/469 (baseline 458/458).
11. **Validation native** : 16 scripts dans Obsidian 1.14.5 : 12 verts ; m6, m6-5,
    m11-upgrade échouent comme à la baseline ; m10 et m11-fresh échouent sur la
    durée (point 1 du verdict). Navigation vérifiée sans aucune écriture.
12. **Performance** : tableau comparatif m10 dans VALIDATION §3 ; trois causes
    trouvées et corrigées (couches de peinture, icônes par ligne, rendus d'icônes).
13. **Captures** : `screenshots/before` et `screenshots/after`, 7 vues × 2 tailles
    × 2 thèmes.
14. **Défauts** : P0, P1, P2 intacts ; m6/m6-5 instables préexistants ; régression
    de durée de création en masse (nouvelle).
15. **Limitations** : Linux uniquement, pas de recette humaine, thème par défaut
    seulement, mesures de performance bruitées (±5 %).
16. **Livrables** : [DESIGN-IMPLEMENTATION](DESIGN-IMPLEMENTATION.md) ·
    [FUNCTIONAL-MAPPING](FUNCTIONAL-MAPPING.md) ·
    [DEFERRED-FEATURES](DEFERRED-FEATURES.md) ·
    [PROTECTED-ZONES-CHECK](PROTECTED-ZONES-CHECK.md) ·
    [VALIDATION](VALIDATION.md) · [HANDOFF](HANDOFF.md) · [screenshots](screenshots/).
17. **Verdict** : prêt sous conditions (ci-dessus).

## Critères d'acceptation (§33)

| Critère | État |
|---|---|
| Baseline vérifiée | ✅ |
| Dix modifications préservées | ✅ |
| Direction visuelle V2 | ✅ (écarts documentés) |
| Environnement généraliste | ✅ textes génériques, Story optionnel, Workspace non narratif testé |
| Fonctionnalités accessibles | ✅ |
| React Flow conservé | ✅ |
| Formats, UUID, logique métier inchangés | ✅ |
| Positions Brainstorm et ordre du Plot indépendants | ✅ (aucun code concerné modifié ; smokes m8/m9 verts) |
| Tests existants | ⚠️ échecs expliqués ; m10/m11-fresh empêchent une validation complète |
| Aucun faux comportement | ✅ |
| Zones sensibles justifiées | ✅ |
| Données réelles intactes | ✅ coffres jetables uniquement |
| Limitations documentées | ✅ |
| P0 identifié comme blocage | ✅ |
| Propositions reportées documentées | ✅ |
| HANDOFF pour Codex | ✅ |
