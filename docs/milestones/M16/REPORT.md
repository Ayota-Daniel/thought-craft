# M16 — Finalisation de Story V1

Les parcours métier Story ont été rejoués sur fichiers réels dans les quatre combinaisons de stockage et de notes. Deux corrections ciblées passent sur un banc de reproduction simulé. Le lanceur Obsidian échoue dans `ProcessSingleton` avant l’interface, ce qui laisse les validations natives ouvertes.

## Référence et changements

Le point de départ est `8155b84128f5e4eaabbbb98206cb8b33d0dbc31e` sur `feat/m15-data-portability`. Le bundle M15 et les ZIP ont été contrôlés avec son manifeste. M14, M13B, M13A et M12D figurent parmi les ancêtres vérifiés. La branche de livraison est `feat/m16-story-finalization`. Le SHA final et les empreintes de livraison figurent dans `M16-manifest.txt`.

- **Location, Plot et Create From** — Entrée dans le champ de titre emprunte le même formulaire validé que le bouton. Le raccourci local à la modale laisse le corps multiligne et la composition IME fonctionner. Les soumissions répétées sont absorbées pendant l’écriture. L’échec préserve le brouillon. Le banc injecte une interception de la touche par l’hôte et reproduit l’absence de création avec M15. La cause de l’incident observé dans Obsidian reste à confirmer.
- **Premier Workspace et panneaux** — Une mutation pouvait être publiée entre le premier rendu React et son abonnement, laissant la liste affichée périmée. Les consommateurs React utilisent désormais la révision du registre comme instantané observable. Une écriture rejetée ne change pas la révision. Deux panneaux convergent après création, renommage, sélection et rechargement dans le banc. Le premier démarrage réel reste à recetter. [ADR-052](../../architecture/ARCHITECTURE-DECISIONS.md#adr-052)
- **Protections et portabilité** — Les essais recoupent fichiers, UUID, relations, rangs, positions et groupes. Deux sessions sur le même projet portable refusent d’écraser une configuration modifiée depuis le chargement. Les parcours M15 et M13B ont été rejoués séparément sur disque. [Validation](VALIDATION.md)
- **Périmètre** — Les distributions gardent les gardes pilote. Le backlog visuel reste la référence pour le futur travail visuel. Le moteur générique conserve ses responsabilités et Story ses projections. [Passation](HANDOFF.md)

## Verdicts de clôture

| Décision | Verdict | Preuves et conditions |
|---|---|---|
| Finalisation fonctionnelle de Story V1 | Livrée pour recette | Quatre combinaisons vérifiées sur disque, 588 tests réussis et gestes clavier et panneaux simulés. |
| Validation native de Story V1 | Bloquée | Échec Electron avant le renderer. Rejouer la matrice native, les parcours historiques et les performances. |
| Stockage portable sur coffre réel | Activation différée | Migration, reprise et restauration passent sur fixtures. L’hôte réel et la recette propriétaire restent à valider. |
| Notes V2 sur coffre réel | Activation différée | Interopérabilité Properties, YAML et récupération native encore ouvertes. V1 demeure le format de création standard. |
| Autorisation technique de fusion sur `main` | Différée | Recette native et résultats M10, fraîche installation et upgrades nécessaires. |
| Préparation à la publication publique | Différée | Les distributions sont destinées à la recette. L’acceptation native et du propriétaire reste requise. |
| Autorisation de commencer M17 | En attente | Les résultats de recette, les conditions d’activation et l’accord du propriétaire restent nécessaires. |

[Recette locale](NATIVE-TEST-GUIDE.md) · [Acceptation Story](STORY-ACCEPTANCE.md) · [Performances](PERFORMANCE.md) · [Points ouverts](OPEN-ISSUES.md)
