# M12C · audit indépendant du redesign

**Partiellement terminé. Prêt sous conditions pour une recette humaine sur coffre jetable. Fusion à différer.** Version M12B b6230b6, référence avant redesign ff23a7a, corrections sur audit/m12c-post-redesign. Le projet conserve le parcours généraliste et Story facultatif.

Les 469 tests de Claude ont été rejoués. Les deux nouveaux tests de date portent C à 471 tests réussis, 21 fichiers. Build, typecheck, lint et packaging passent. La sélection de l’Inbox et le septième fil du Plot ont aussi été actionnés en DOM simulé. Le travail de Claude préserve le moteur et les formats persistants ; deux modifications de formatage en zone sensible ont été vérifiées octet par octet après normalisation.

La médiane de l’Inbox sur 595 notifications passe de 1115 ms (A) à 1422 ms (B), puis 545 ms (C). Le gain porte sur le coût de rendu local. Le temps natif de création des fichiers, la géométrie Brainstorm et l’intégrité des fichiers au parcours complet doivent être vérifiés sur le poste Obsidian. Les 15 smokes natifs ont été tentés, tous bloqués au démarrage sous Electron. Le packaging constitue le seizième contrôle et passe. La suite historique compte 11 réussites dans la passe M12B, en incluant le packaging.

Le P0 Brainstorm (position perdue après lecture transitoirement impossible) et le P1 (UUID copiés) sont reproduits. Le P2 d’indexation demeure. Aucun changement des données réelles, de seuil de test ou de modèle métier. La branche de Claude et main sont préservées.

- [Diff et zones protégées](DIFF-AUDIT.md)
- [Défauts et risques](FINDINGS.md) · [Corrections](CORRECTIONS.md)
- [Comparaison A/B/C et mesures brutes](PERFORMANCE-COMPARISON.md)
- [Résultats et limites](VALIDATION.md) · [Comparaisons visuelles archivées](../../redesign/M12B/screenshots/)
- [Installer et tester sur un coffre jetable](HUMAN-ACCEPTANCE.md) · [Transmission](HANDOFF.md)
