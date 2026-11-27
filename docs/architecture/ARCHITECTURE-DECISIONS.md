# Thoughtcraft — Registre évolutif des décisions d’architecture (ADR)

**Version initiale rétrospective : 27 novembre 2026 · référence M13B (`af23deb4edf3655791b490bbc2122af2d12f5af5`).**

> Donner forme aux idées, quelles qu’elles soient, en toute liberté.

## Objet et mode d'emploi

Ce registre conserve le **pourquoi** des décisions structurantes, les alternatives et compromis, les restrictions propres à Obsidian, et les conditions de réexamen. Il ne remplace ni les spécifications du format, ni les rapports de tests, ni le backlog visuel. Il doit accompagner le projet jusqu'à une éventuelle application autonome.

Ce premier inventaire est rétrospectif : il repose sur les discussions historiques accessibles et les rapports M12A–M13B transmis. Les choix anciens dont la preuve détaillée n'est pas disponible restent à recouper dans les rapports du dépôt. Il n'est pas présenté comme exhaustif ni comme un audit indépendant du code.

**Emplacement recommandé dans le dépôt :** `docs/architecture/ARCHITECTURE-DECISIONS.md`. Si un registre existe déjà, fusionner les informations sans supprimer l'historique ni créer deux sources de vérité.

### Convention

- **Validée** : orientation explicitement retenue par le propriétaire dans les échanges.
- **Retenue techniquement** : décision rapportée comme adoptée dans le code ou comme règle du contrat, sans présumer une approbation personnelle explicite de chaque détail.
- **Proposée / ouverte** : arbitrage non définitivement validé ou dépendant de preuves.
- **Reportée** : évolution non prioritaire, à réexaminer lorsqu'un besoin concret apparaît.
- L'état d'implémentation et celui de validation sont distincts du statut de décision. « Testé » doit préciser simulation, fichiers réels, Obsidian natif ou recette humaine.
- **Autonomie** : « invariant » = principe à préserver, « adaptateur » = contrainte de l'hôte à réexaminer, « réévaluer » = compromis révisable, jamais autorisation automatique de casser des données.

### Règles de maintenance

À chaque milestone, lire ce registre, référencer les ADR concernées et enregistrer tout nouvel arbitrage durable avant clôture. Inclure contexte, décision, alternatives, bénéfices, coûts, preuve et condition de réexamen. Ne pas inscrire chaque petit changement CSS ou correction triviale. Ne pas réécrire silencieusement une décision passée : conserver son identifiant, ajouter une date et le lien vers la décision qui la remplace. Ne pas inventer une validation ni transformer un choix de l'assistant en choix du propriétaire. À chaque changement important, indiquer ce que l'indépendance d'Obsidian permettrait de simplifier et ce qui doit continuer à être garanti. Les références aux rapports sont à compléter avec les chemins et commits exacts lors de l'intégration au dépôt.

## Index


- [ADR-001 — Vision généraliste et structuration facultative](#adr-001)
- [ADR-002 — Core, spécialisations et hôtes](#adr-002)
- [ADR-003 — Markdown comme source de vérité](#adr-003)
- [ADR-004 — Identité indépendante du chemin](#adr-004)
- [ADR-005 — Types et propriétés réutilisables](#adr-005)
- [ADR-006 — Workspace comme espace logique](#adr-006)
- [ADR-007 — Relations dirigées stockées une seule fois](#adr-007)
- [ADR-008 — Create From non destructif](#adr-008)
- [ADR-009 — Brainstorm comme vue spatiale](#adr-009)
- [ADR-010 — Story facultatif par Workspace](#adr-010)
- [ADR-011 — Plot et ordre narratif indépendants de Brainstorm](#adr-011)
- [ADR-012 — Plot Threads construits sur les relations existantes](#adr-012)
- [ADR-013 — Présentation des fils : six colonnes, pas six relations](#adr-013)
- [ADR-014 — Persistance prudente, échecs partiels visibles](#adr-014)
- [ADR-015 — Index runtime et optimisation proportionnée](#adr-015)
- [ADR-016 — MetadataCache comme accélérateur, pas arbitre](#adr-016)
- [ADR-017 — Rendus et notifications : corriger les coûts mesurés](#adr-017)
- [ADR-018 — React Flow conservé, pas de double travail Canvas](#adr-018)
- [ADR-019 — Séparer données créatives, préférences et caches](#adr-019)
- [ADR-020 — Templates distincts des spécialisations programmées](#adr-020)
- [ADR-021 — Mobile Essentials et taille de surface](#adr-021)
- [ADR-022 — Thèmes Obsidian et présentation non persistante](#adr-022)
- [ADR-023 — Redesign fidèle mais reporté](#adr-023)
- [ADR-024 — P0 : conserver une disposition en cas d'incertitude](#adr-024)
- [ADR-025 — P1 : bloquer les UUID ambigus](#adr-025)
- [ADR-026 — Version de note indépendante de la configuration](#adr-026)
- [ADR-027 — Un modèle métier, deux représentations temporaires](#adr-027)
- [ADR-028 — Propriétés explicites V2 à la racine du YAML](#adr-028)
- [ADR-029 — Défauts hérités non matérialisés](#adr-029)
- [ADR-030 — Collisions et clés de propriété stables](#adr-030)
- [ADR-031 — Catalogue natif vérifié pour de nouvelles liaisons](#adr-031)
- [ADR-032 — Valeurs natives invalides visibles et corrigeables](#adr-032)
- [ADR-033 — UUID source de vérité, WikiLink projection dérivée](#adr-033)
- [ADR-034 — Divergences de projection et changements manuels](#adr-034)
- [ADR-035 — Annotations YAML : blocage conservateur](#adr-035)
- [ADR-036 — Migration explicite, inventaire et revalidation](#adr-036)
- [ADR-037 — Restauration : ne pas écraser les modifications ultérieures](#adr-037)
- [ADR-038 — Garde d'activation, niveaux de validation et budget](#adr-038)
- [ADR-039 — Code humainement maintenable et décisions proportionnées](#adr-039)
- [ADR-040 — Documentation publique, licence et décisions historiques](#adr-040)


## Décisions détaillées


<a id="adr-001"></a>
### ADR-001 — Vision généraliste et structuration facultative

**Identifiant :** ADR-001  
**Statut / origine :** Validée · fondation du projet, réaffirmée M12

- **Décision :** Un moteur créatif, non un outil exclusivement narratif. Capture libre et non linéaire ; structuration progressive et optionnelle ; Story est la première spécialisation. Ne pas imposer de tri ni d'onboarding narratif.
- **Alternatives et compromis :** Se limiter aux écrivains simplifierait le positionnement, mais contredirait la vision et réduirait les usages futurs. Communiquer par cas concrets plutôt que réduire le moteur.
- **Implémentation et preuves :** Les vues génériques et Story facultatif sont rapportés comme préservés en M13B.
- **Réexamen lors de l'autonomie :** Invariant. Réexaminer la communication commerciale, pas imposer une méthode de pensée.
- **Sources à rattacher :** Discussions initiales ; arbitrage explicite après analyse Claude, M12 ; REPORT M13B.


<a id="adr-002"></a>
### ADR-002 — Core, spécialisations et hôtes

**Identifiant :** ADR-002  
**Statut / origine :** Validée pour la direction · séparation progressive

- **Décision :** Priorité au plugin Obsidian ; moteur TypeScript générique séparé autant que nécessaire des services Vault, FileManager, métadonnées et UI. Story est une spécialisation. Pas d'extraction prématurée d'un produit autonome.
- **Alternatives et compromis :** Une application autonome parallèle et une abstraction universelle augmenteraient la maintenance sans besoin immédiat. Préparer l'évolution sans la réaliser maintenant.
- **Implémentation et preuves :** Architecture domaine/application/infrastructure décrite dans M12A ; M13B conserve un modèle métier. Indépendance complète non démontrée.
- **Réexamen lors de l'autonomie :** Adaptateur. Lors du projet autonome, recenser imports Obsidian, contrats de fichiers, index, notifications et éditeur ; extraire seulement les contrats utiles.
- **Sources à rattacher :** Échanges d'octobre et novembre ; M12A ARCHITECTURE / HANDOFF à recouper ; REPORT M13B.


<a id="adr-003"></a>
### ADR-003 — Markdown comme source de vérité

**Identifiant :** ADR-003  
**Statut / origine :** Retenue techniquement · M0–M13B

- **Décision :** Les notes Markdown portent contenu, identité et valeurs explicites. Le dépôt de fichiers fait foi ; les vues et index ne deviennent pas des bases concurrentes. Pas de base de données/backend imposé dans la première version.
- **Alternatives et compromis :** Un stockage propriétaire peut faciliter certaines requêtes, mais réduit la lisibilité et la portabilité. Les scans et la synchronisation sont le coût du modèle fichier.
- **Implémentation et preuves :** Notes historiques et conversion testées ; édition Obsidian V2 non vérifiée nativement.
- **Réexamen lors de l'autonomie :** Invariant pour la portabilité. Une base de données autonome peut servir d'index/cache reconstructible ; tout autre changement de source de vérité nécessite une nouvelle décision et un plan d'export.
- **Sources à rattacher :** M0, M12A, DATA-MODEL-V2 M13A, REPORT M13B.


<a id="adr-004"></a>
### ADR-004 — Identité indépendante du chemin

**Identifiant :** ADR-004  
**Statut / origine :** Retenue techniquement · M0, M12D, M13

- **Décision :** UUID stable (`bs_id` puis `tc_id`), conservé lors des déplacements, renommages et conversions ; comparaison d'identité insensible à la casse selon M13A, représentation stockée préservée. Le chemin est un localisateur, pas une identité.
- **Alternatives et compromis :** Un titre ou chemin comme identifiant serait simple mais fragile lors de renommages, collisions et déplacements. Le coût est une résolution d'identité et la détection des doublons.
- **Implémentation et preuves :** Tests historiques et tests V1/V2 ; identité réelle d'un fichier jamais lisible inconnue.
- **Réexamen lors de l'autonomie :** Invariant. L'application autonome peut choisir son générateur et index, mais doit conserver les identités importées.
- **Sources à rattacher :** M0–M2 ; DATA-MODEL-V2 M13A ; M12D REPORT.


<a id="adr-005"></a>
### ADR-005 — Types et propriétés réutilisables

**Identifiant :** ADR-005  
**Statut / origine :** Retenue techniquement · M1–M4

- **Décision :** Entité générique ; propriétés locales et schémas de type ; définitions séparées des valeurs ; types globaux activables par Workspace. Conserver Text, Number, Rating, Boolean, Select et leurs contraintes.
- **Alternatives et compromis :** Des classes métier par type ou par domaine dupliqueraient le moteur. La configuration générique demande validation et gestion des collisions.
- **Implémentation et preuves :** Implémentation historique rapportée ; V2 réutilise le même modèle ; fixtures hors Story en M13A.
- **Réexamen lors de l'autonomie :** Invariant. Les nouvelles catégories de propriétés ou vues doivent être justifiées par les usages.
- **Sources à rattacher :** Rapports M1–M4 à recouper ; DATA-MODEL-V2 M13A §§ définitions ; M13B.


<a id="adr-006"></a>
### ADR-006 — Workspace comme espace logique

**Identifiant :** ADR-006  
**Statut / origine :** Retenue techniquement · M4 et M12B

- **Décision :** Workspace à identifiant stable ; activation des types et expériences par espace. Ne pas redéfinir un Workspace comme un dossier du coffre. Une modification visuelle du nom ne doit pas déplacer les notes.
- **Alternatives et compromis :** Le dossier comme identité serait plus intuitif mais lie la structure créative à l'arborescence physique. La séparation permet une organisation personnelle libre.
- **Implémentation et preuves :** Fonctionnalités historiques préservées selon M12B/M13B ; retard du premier Workspace non reproduit sur banc.
- **Réexamen lors de l'autonomie :** Invariant. L'hôte autonome peut présenter des espaces ou collections indépendamment du stockage.
- **Sources à rattacher :** M4, limites redesign M12B, REPORT M12D.


<a id="adr-007"></a>
### ADR-007 — Relations dirigées stockées une seule fois

**Identifiant :** ADR-007  
**Statut / origine :** Retenue techniquement · M2–M13B

- **Décision :** La source porte la relation, son ID, type, UUID cible et métadonnées ; relations entrantes dérivées. Vocabulaire générique extensible par Workspace. Ne pas maintenir deux copies métier concurrentes.
- **Alternatives et compromis :** Une relation réciproque dupliquée facilite la lecture mais crée des risques de divergence. Le coût de la recherche inverse est compensable par un index dérivé.
- **Implémentation et preuves :** Historique M2/M3 ; V2 préserve ordre, contenu, type et direction. Entrants par scan signalés dans l'audit M12A.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome peut utiliser une table/index inverse sans modifier la sémantique métier.
- **Sources à rattacher :** M2–M4 ; DATA-MODEL-V2 M13A ; REPORT M13B.


<a id="adr-008"></a>
### ADR-008 — Create From non destructif

**Identifiant :** ADR-008  
**Statut / origine :** Retenue techniquement · M2 et M12B

- **Décision :** Créer une nouvelle entité depuis une idée et conserver la source ; utiliser les relations existantes pour exprimer la provenance. Ne pas transformer ou supprimer silencieusement l'idée source.
- **Alternatives et compromis :** Une conversion destructrice évite deux cartes mais perd le contexte créatif. Le nombre d'entités augmente, acceptable tant que l'utilisateur le choisit.
- **Implémentation et preuves :** Parcours historique et exigences de non-régression M12B/M12C.
- **Réexamen lors de l'autonomie :** Invariant. Les futures opérations de conversion destructrice nécessitent un choix distinct et explicite.
- **Sources à rattacher :** M2 ; prompt M12B, dialogues.


<a id="adr-009"></a>
### ADR-009 — Brainstorm comme vue spatiale

**Identifiant :** ADR-009  
**Statut / origine :** Retenue techniquement · M5–M6

- **Décision :** Les positions, groupes et viewport décrivent une disposition visuelle ; ils ne changent pas le sens des entités ou les relations métier. Les opérations Brainstorm autour d'une idée et les groupes restent distincts des liens sémantiques.
- **Alternatives et compromis :** Fusionner disposition et données métier serait tentant, mais un déplacement visuel pourrait altérer le projet. Un stockage de disposition séparé doit rester fiable.
- **Implémentation et preuves :** Persisté en configuration à M13B ; protection P0 ajoutée M12D.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome pourra changer le moteur graphique et le format des layouts sans réécrire le sens des relations.
- **Sources à rattacher :** M5–M6 ; DATA-MODEL-V2 M13A ; REPORT M12D/M13B.


<a id="adr-010"></a>
### ADR-010 — Story facultatif par Workspace

**Identifiant :** ADR-010  
**Statut / origine :** Validée / retenue techniquement · M7

- **Décision :** Activation explicite ; ne pas activer automatiquement à la migration et ne pas imposer la navigation Story aux Workspaces non narratifs.
- **Alternatives et compromis :** Intégrer Story au cœur réduirait les adaptations de vues mais enfermerait le produit dans la narration.
- **Implémentation et preuves :** M7 livré historiquement ; Workspace non narratif testé en M12B et modèle commun M13B.
- **Réexamen lors de l'autonomie :** Invariant. La future application doit laisser le choix des environnements créatifs.
- **Sources à rattacher :** M7 ; arbitrages M12 ; REPORT M13B.


<a id="adr-011"></a>
### ADR-011 — Plot et ordre narratif indépendants de Brainstorm

**Identifiant :** ADR-011  
**Statut / origine :** Validée / retenue techniquement · M8

- **Décision :** Les scènes peuvent rester Unplaced ; sections et rangs narratifs espacés sont persistés dans l'extension `bs_story` puis `tc_story`. Déplacer une carte Brainstorm n'altère pas les rangs Plot et réciproquement.
- **Alternatives et compromis :** Une seule disposition serait plus simple mais confondrait exploration spatiale et ordre de narration. Deux vues doivent rester cohérentes sans être identiques.
- **Implémentation et preuves :** Tests historiques et vérifications de rangs/coordonnées M12D–M13B.
- **Réexamen lors de l'autonomie :** Invariant. Une future timeline ou autre vue doit distinguer ordre métier et layout.
- **Sources à rattacher :** M8–M10 ; DATA-MODEL-V2 M13A ; REPORT M12D.


<a id="adr-012"></a>
### ADR-012 — Plot Threads construits sur les relations existantes

**Identifiant :** ADR-012  
**Statut / origine :** Retenue techniquement · M9

- **Décision :** Les fils sont des entités. L'appartenance scène–fil est dérivée des associations existantes ; les rapports historiques décrivent `related-to` interprété dans les deux orientations pour cette projection, sans supprimer la direction du moteur. À confirmer dans le code avant extension.
- **Alternatives et compromis :** Créer un stockage séparé des appartenances dédoublerait la relation. La projection doit définir précisément ses règles, sans inventer des événements narratifs.
- **Implémentation et preuves :** Associations préservées M13B ; règle exacte historique à recouper.
- **Réexamen lors de l'autonomie :** Invariant pour la source de vérité ; réévaluer la règle d'association si une relation spécialisée devient nécessaire.
- **Sources à rattacher :** M9 (rapport historique à recouper) ; DATA-MODEL-V2 M13A.


<a id="adr-013"></a>
### ADR-013 — Présentation des fils : six colonnes, pas six relations

**Identifiant :** ADR-013  
**Statut / origine :** Retenue techniquement · M12B/C

- **Décision :** Le métier du Plot affiche au plus six fils sélectionnés ; couleurs dérivées, sans données persistantes. Le filtrage et les associations au-delà du sixième restent disponibles. La représentation ne doit pas signifier progression ou abandon d'intrigue.
- **Alternatives et compromis :** Une matrice illimitée coûte de l'espace et du rendu ; le plafond est seulement visuel, pas métier.
- **Implémentation et preuves :** Septième fil testé en DOM simulé M12C ; acceptation native et ergonomique à confirmer.
- **Réexamen lors de l'autonomie :** Réévaluer selon les projets réels et lors de la finition visuelle ; l'autonome n'est pas tenu au plafond de six.
- **Sources à rattacher :** HANDOFF M12B ; VALIDATION M12C.


<a id="adr-014"></a>
### ADR-014 — Persistance prudente, échecs partiels visibles

**Identifiant :** ADR-014  
**Statut / origine :** Retenue techniquement · M9–M10

- **Décision :** Préserver le contenu, vérifier l'identité et les préconditions avant écriture ; détecter les états périmés et les échecs partiels ; permettre la reprise. Ne pas prétendre qu'une opération multi-fichiers est atomique si elle ne l'est pas.
- **Alternatives et compromis :** Une transaction implicite simplifierait l'UI mais masquerait les risques réels d'I/O. Le coût de la prudence est un parcours de récupération et des diagnostics.
- **Implémentation et preuves :** M10 : 439 tests annoncés historiquement ; mécanismes renforcés en M12D/M13B ; concurrence native non validée.
- **Réexamen lors de l'autonomie :** Invariant. Un stockage autonome transactionnel pourrait offrir de vraies transactions et simplifier la récupération, avec preuves.
- **Sources à rattacher :** M9/M10, M12A, M13A MIGRATION-PLAN.


<a id="adr-015"></a>
### ADR-015 — Index runtime et optimisation proportionnée

**Identifiant :** ADR-015  
**Statut / origine :** Validée pour la direction · M0/M14

- **Décision :** Index dérivé reconstructible. Recherche directe ID/chemin via Maps complémentaires lorsque nécessaire, et index inverse des relations si les mesures le justifient. Ne pas introduire d'index persistant concurrent des notes.
- **Alternatives et compromis :** Scan simple adapté aux petits volumes ; coût croissant sur grands coffres. Des Maps supplémentaires nécessitent des invariants de mise à jour et de mémoire.
- **Implémentation et preuves :** M12D possède déjà deux tables de revendications d'identité par chemin/ID ; M14 doit inspecter leur rôle réel avant d'ajouter quoi que ce soit. Reconstruction M12A : 5,44 s médiane sur 25 000 notes synthétiques hors UI.
- **Réexamen lors de l'autonomie :** Invariant pour les données dérivées ; réévaluer structures et coûts dans l'hôte autonome. Éviter la duplication des tables existantes.
- **Sources à rattacher :** M12A performance, REPORT M12D § P1, échanges M14.


<a id="adr-016"></a>
### ADR-016 — MetadataCache comme accélérateur, pas arbitre

**Identifiant :** ADR-016  
**Statut / origine :** Proposée · M14

- **Décision :** Évaluer MetadataCache pour réduire les lectures inutiles, avec relecture ciblée ou attente quand le cache est absent, périmé ou incomplet. Ne jamais utiliser un cache incomplet comme preuve de suppression ou d'unicité.
- **Alternatives et compromis :** Les lectures directes peuvent coûter cher ; un cache accélère l'identification mais ne garantit ni fraîcheur ni fidélité de la syntaxe YAML.
- **Implémentation et preuves :** Pas d'implémentation M14 vérifiée à ce jour.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut contrôler son parseur et son cache, et définir un contrat de fraîcheur plus précis.
- **Sources à rattacher :** Analyse M12A ; direction M14 ; garde-fous M12D/M13B.


<a id="adr-017"></a>
### ADR-017 — Rendus et notifications : corriger les coûts mesurés

**Identifiant :** ADR-017  
**Statut / origine :** Retenue techniquement / proposée · M12C/M14

- **Décision :** Optimiser localement les rendus et recalculs inutiles. Ne pas suspendre les vues simplement parce qu'elles n'ont pas le focus ; plusieurs panneaux peuvent être visibles. Pas de refonte globale des notifications sans profilage.
- **Alternatives et compromis :** Une architecture d'événements plus complexe ou un système de visibilité n'est pas nécessaire si une correction simple suffit.
- **Implémentation et preuves :** M12C : Inbox 1 422 → 545 ms en DOM simulé ; Plot 627 → 632 ms. Temps total natif non vérifié. M14 doit mesurer de nouveau.
- **Réexamen lors de l'autonomie :** Adaptateur pour le cycle de vie des panneaux Obsidian ; invariant pour la préservation des états et données.
- **Sources à rattacher :** PERFORMANCE-COMPARISON M12C ; M13B VALIDATION.


<a id="adr-018"></a>
### ADR-018 — React Flow conservé, pas de double travail Canvas

**Identifiant :** ADR-018  
**Statut / origine :** Validée · novembre 2026

- **Décision :** Conserver React Flow pour le Brainstorm. Ne pas remplacer le moteur graphique ni développer import/export Canvas par anticipation.
- **Alternatives et compromis :** Canvas peut améliorer certaines formes d'interopérabilité, mais maintenir deux représentations et traduire les métadonnées ajoute du travail sans demande concrète.
- **Implémentation et preuves :** React Flow conservé pendant M12B ; intégration Canvas explicitement reportée.
- **Réexamen lors de l'autonomie :** Réévaluer seulement si besoin utilisateur concret ou limitation mesurée. L'autonome peut garder React Flow sans dépendre de Canvas.
- **Sources à rattacher :** Décision explicite du propriétaire après analyse Claude, M12.


<a id="adr-019"></a>
### ADR-019 — Séparer données créatives, préférences et caches

**Identifiant :** ADR-019  
**Statut / origine :** Validée pour la direction · M15 à venir

- **Décision :** Conserver dans `data.json` les paramètres techniques pertinents ; déplacer les définitions de types, Workspaces, layouts et futurs templates vers un dossier Thoughtcraft dédié dans le coffre. Emplacement et granularité exacts à confirmer.
- **Alternatives et compromis :** Tout dans `data.json` est simple mais moins portable ; plusieurs fichiers facilitent sauvegarde et partage, augmentent les risques de conflits et la complexité de persistance.
- **Implémentation et preuves :** M13B conserve le stockage de configuration ; séparation générale non implémentée.
- **Réexamen lors de l'autonomie :** Adaptateur/réévaluer. L'autonome peut définir un répertoire de projet et son format sans suivre `.obsidian/plugins`, tout en important le stockage plugin.
- **Sources à rattacher :** Décision explicite M12 ; DATA-MODEL-V2 M13A ; M13B.


<a id="adr-020"></a>
### ADR-020 — Templates distincts des spécialisations programmées

**Identifiant :** ADR-020  
**Statut / origine :** Validée pour l'objectif · M17/M18 à venir

- **Décision :** Un template configure types, propriétés, relations, vues et workflows existants et doit idéalement être partageable sans code. Une spécialisation peut ajouter une fonctionnalité métier (ex. Plot). Construire d'autres usages après consolidation.
- **Alternatives et compromis :** Un framework universel immédiat serait prématuré ; des modules indépendants par domaine dupliqueraient le moteur. Tester les mécanismes génériques par plusieurs cas réels.
- **Implémentation et preuves :** Fixtures conceptuelles Game Design, Research, Project Design M13A ; pas de templates disponibles au-delà des capacités existantes.
- **Réexamen lors de l'autonomie :** Invariant pour la configurabilité. Réévaluer formats et extension de vues quand de vrais templates sont construits.
- **Sources à rattacher :** Vision et arbitrage M12 ; EXAMPLES/VALIDATION M13A.


<a id="adr-021"></a>
### ADR-021 — Mobile Essentials et taille de surface

**Identifiant :** ADR-021  
**Statut / origine :** Validée · M12

- **Décision :** Au départ, capture rapide, Inbox, recherche et modifications simples ; pas de reproduction intégrale Brainstorm/Plot sur téléphone. Adapter ultérieurement selon espace d'affichage et capacités réelles, pas seulement Android/iOS.
- **Alternatives et compromis :** Tout porter dès maintenant consomme du temps au détriment du cœur. Le grand écran d'un mobile ne garantit pas la disponibilité des APIs.
- **Implémentation et preuves :** Support mobile non activé ni validé à M13B.
- **Réexamen lors de l'autonomie :** Adaptateur. Réévaluer l'interface et les capacités pour l'application autonome, tablettes et grands écrans.
- **Sources à rattacher :** Décision explicite du propriétaire M12.


<a id="adr-022"></a>
### ADR-022 — Thèmes Obsidian et présentation non persistante

**Identifiant :** ADR-022  
**Statut / origine :** Retenue techniquement · M12B

- **Décision :** Respecter accent et police du coffre ; dériver couleurs/icônes de présentation sans ajouter de métadonnées. Scoped CSS, réduction de mouvement ; ne pas charger une police distante nécessaire au plugin.
- **Alternatives et compromis :** Imposer une identité fixe augmente la fidélité à une maquette, mais réduit l'intégration et le contrôle de l'utilisateur. L'accent autonome pourra être différent.
- **Implémentation et preuves :** Tokens et CSS implémentés selon M12B/M12C ; thèmes communautaires et recette native C non confirmés.
- **Réexamen lors de l'autonomie :** Adaptateur. Choisir les tokens/polices de l'application autonome librement, garder thèmes et accessibilité comme objectifs.
- **Sources à rattacher :** DESIGN-IMPLEMENTATION M12B ; M12C.


<a id="adr-023"></a>
### ADR-023 — Redesign fidèle mais reporté

**Identifiant :** ADR-023  
**Statut / origine :** Validée · recette M12B/C

- **Décision :** Suspendre le grand redesign jusqu'à l'avancement fonctionnel ; préserver les maquettes et le VISUAL-BACKLOG. À la reprise, comparer réellement chaque écran à la maquette, sans confondre tests de code et validation graphique.
- **Alternatives et compromis :** Le redesign M12B préserve le moteur mais sa fidélité visuelle n'a pas été acceptée. Ne pas multiplier les travaux cosmétiques maintenant.
- **Implémentation et preuves :** UX-001 à UX-004 documentés ; original HTML non versionné selon M12D.
- **Réexamen lors de l'autonomie :** Réévaluer à M20. L'autonome peut avoir un design différent si choisi explicitement ; l'acceptation doit rester humaine.
- **Sources à rattacher :** Retour utilisateur avec captures ; VISUAL-BACKLOG M12D.


<a id="adr-024"></a>
### ADR-024 — P0 : conserver une disposition en cas d'incertitude

**Identifiant :** ADR-024  
**Statut / origine :** Retenue techniquement · M12D

- **Décision :** Absence d'index ≠ suppression. Conserver positions, groupes, appartenances, viewport si note illisible, ambiguë ou inconnue ; nettoyage sur preuve de suppression selon règles existantes.
- **Alternatives et compromis :** Une suppression hors session peut laisser une position dormante. Quelques données inutilisées sont préférables à une perte irréversible ; pas de garbage collector supplémentaire sans besoin.
- **Implémentation et preuves :** Repros M12D corrigées sur banc ; tests M13B V1/V2 ; natif bloqué.
- **Réexamen lors de l'autonomie :** Invariant. Un stockage autonome peut fournir des preuves de suppression plus fortes (transactions/tombstones) et rendre le nettoyage plus sûr.
- **Sources à rattacher :** REPORT M12D §§ P0 ; REPORT/VALIDATION M13B.


<a id="adr-025"></a>
### ADR-025 — P1 : bloquer les UUID ambigus

**Identifiant :** ADR-025  
**Statut / origine :** Retenue techniquement · M12D/M13B

- **Décision :** Conserver les revendications de chaque chemin, refuser la résolution et les mutations sur ID ambigu ; exposer les chemins via Show conflicting note IDs. Pas de régénération, suppression ni rattachement silencieux. Revalider après attente I/O.
- **Alternatives et compromis :** L'utilisateur doit résoudre le conflit. Une note jamais lue peut contenir un UUID encore inconnu ; la protection porte sur les identités observables.
- **Implémentation et preuves :** Tests M12D et mixtes M13B ; natif non validé.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome pourrait empêcher la duplication lors d'une opération contrôlée et offrir un résolveur explicite, mais les imports et fichiers externes restent à vérifier.
- **Sources à rattacher :** REPORT M12D §§ P1 ; REPORT M13B.


<a id="adr-026"></a>
### ADR-026 — Version de note indépendante de la configuration

**Identifiant :** ADR-026  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** `tc_data_version: 2` ; préfixe `tc_` pour les clés réservées connues. Conserver les UUID, dates, types et autres identifiants ; ne pas remplacer globalement les chaînes `bs_`, préserver clés inconnues et étrangères. `configVersion` indépendant.
- **Alternatives et compromis :** Une migration générale par remplacement textuel serait simple mais destructive. Un contrat explicite permet compatibilité et diagnostics.
- **Implémentation et preuves :** Lecteur V1/V2 intégré ; création V1 par défaut, V2 réservée au pilote ; conversion réelle native non vérifiée.
- **Réexamen lors de l'autonomie :** Invariant pour le versionnement et la compatibilité ; réévaluer le contrat d'export/import autonome sans casser les notes historiques.
- **Sources à rattacher :** DATA-MODEL-V2 M13A ; REPORT M13B.


<a id="adr-027"></a>
### ADR-027 — Un modèle métier, deux représentations temporaires

**Identifiant :** ADR-027  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Lecteurs V1/V2 vers un seul modèle Entity ; writers préservent la version d'une note existante ; aucune conversion lors d'une édition ordinaire. Une note ordinaire n'est pas automatiquement adoptée.
- **Alternatives et compromis :** Deux moteurs séparés multiplieraient les divergences ; la compatibilité ajoute des adaptateurs et des tests.
- **Implémentation et preuves :** Coexistence testée sur coffres isolés sans écriture de notes au chargement ; activation V2 générale suspendue.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut sélectionner un format de création propre après validation et conserver des importateurs pour les anciennes versions.
- **Sources à rattacher :** REPORT/VALIDATION M13B.


<a id="adr-028"></a>
### ADR-028 — Propriétés explicites V2 à la racine du YAML

**Identifiant :** ADR-028  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Exposer les scalaires natifs (Text/Select texte, Number/Rating nombre, Boolean booléen). Garder définitions locales dans `tc_properties` et liaisons de schéma dans `tc_schema_keys`. Identité stable des définitions et clé persistante indépendante du libellé.
- **Alternatives et compromis :** L'imbrication V1 facilite le namespace mais limite Properties/Bases et autres outils. Le format plat impose des collisions et des contraintes de types.
- **Implémentation et preuves :** Lecture/édition V2 sur banc et pilote. Édition Properties/Bases/Dataview non validée dans Obsidian réel.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut gérer des types par définition plutôt que par clé globale, mais préserver import/export lisible et la distinction définition/valeur.
- **Sources à rattacher :** DATA-MODEL-V2 M13A ; REPORT M13B.


<a id="adr-029"></a>
### ADR-029 — Défauts hérités non matérialisés

**Identifiant :** ADR-029  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Ne pas écrire systématiquement les valeurs de schéma par défaut. Une valeur explicite supprimée rétablit l'héritage ; distinguer absent, zéro, false et chaîne vide.
- **Alternatives et compromis :** Les outils externes ne voient pas directement une valeur héritée absente ; matérialiser tous les défauts dupliquerait les données et empêcherait leur évolution naturelle.
- **Implémentation et preuves :** Tests M13A/B ; rendu natif à confirmer.
- **Réexamen lors de l'autonomie :** Invariant pour la distinction explicite/héritée. L'autonome peut exposer les valeurs résolues dans ses vues et exports calculés sans les rendre explicites.
- **Sources à rattacher :** DATA-MODEL-V2 M13A ; REPORT M13B.


<a id="adr-030"></a>
### ADR-030 — Collisions et clés de propriété stables

**Identifiant :** ADR-030  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Réutiliser une clé libre compatible ; si occupée ou type incompatible, demander un remappage explicite (ex. `character_role`). Ne pas s'approprier une clé étrangère même si sa valeur concorde. Cohérence par définition de schéma, pas de préfixage systématique.
- **Alternatives et compromis :** Plus de décisions de migration ; éviter de polluer tous les noms natifs et de perdre des propriétés. Pas de registre global supplémentaire sans nécessité ; cohérence des futures entités à vérifier.
- **Implémentation et preuves :** Tests de collisions M13A/B ; catalogue natif non disponible de façon vérifiée hors pilote.
- **Réexamen lors de l'autonomie :** Adaptateur. Dans l'autonome les types peuvent être attachés à des IDs, et les noms peuvent coïncider si la présentation est non ambiguë ; la compatibilité YAML continue d'exiger des clés non destructives.
- **Sources à rattacher :** DECISIONS/EXAMPLES M13A ; REPORT M13B.


<a id="adr-031"></a>
### ADR-031 — Catalogue natif vérifié pour de nouvelles liaisons

**Identifiant :** ADR-031  
**Statut / origine :** Retenue techniquement, ouverte pour l'adaptateur réel · M13B

- **Décision :** Ne pas créer automatiquement de nouvelles correspondances natives sans catalogue de types vérifié. Le pilote dispose d'un catalogue ; l'hôte Obsidian réel reste à vérifier. Éviter la dépendance silencieuse à une API privée.
- **Alternatives et compromis :** Un nom de propriété peut être associé à un type à l'échelle du coffre ; les valeurs YAML ne suffisent pas à distinguer toutes les inférences. Le blocage restreint temporairement de nouvelles opérations V2.
- **Implémentation et preuves :** Disponible seulement dans le pilote selon REPORT M13B.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome peut gérer son propre registre de types sans restriction d'Obsidian ; conserver le contrôle des collisions aux frontières d'import/export.
- **Sources à rattacher :** DECISIONS M13A ; REPORT M13B.


<a id="adr-032"></a>
### ADR-032 — Valeurs natives invalides visibles et corrigeables

**Identifiant :** ADR-032  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Signaler une valeur invalide sans la corriger silencieusement. Garder l'accès au Markdown tant que l'identité est unique ; une liaison locale incomplète doit être diagnostiquée.
- **Alternatives et compromis :** Un rejet global serait plus simple mais empêcherait la correction de la note ; une coercition silencieuse détruirait l'intention de l'utilisateur.
- **Implémentation et preuves :** Validé sur banc M13B ; édition Properties native à vérifier.
- **Réexamen lors de l'autonomie :** Invariant. L'autonome peut contrôler les saisies à la source tout en restant tolérant aux fichiers importés ou externes.
- **Sources à rattacher :** REPORT M13B ; contrat M13A.


<a id="adr-033"></a>
### ADR-033 — UUID source de vérité, WikiLink projection dérivée

**Identifiant :** ADR-033  
**Statut / origine :** Retenue techniquement · M13A/B ; publication native ouverte

- **Décision :** `tc_relations` fait foi. Card affiche le WikiLink résolu ; `tc_related_notes` est la propriété native réservée, privilégiée comme objectif d'intégration au graphe et rétroliens. Aucune publication automatique à M13B. Pas de bloc généré dans le corps.
- **Alternatives et compromis :** La projection affichée évite les écritures dérivées mais ne fournit pas l'interopérabilité native recherchée. Une liste stockée augmente le risque de divergence et exige preuve de provenance. WikiLinks imbriqués moins adaptés aux Properties.
- **Implémentation et preuves :** M13B affiche et signale ; fixture `links` préremplie. Graphe, rétroliens et résolution native non vérifiés.
- **Réexamen lors de l'autonomie :** Adaptateur. Dans l'autonome, le graphe/rétroliens peuvent dériver directement des relations UUID, sans stocker de WikiLinks. Les liens ordinaires restent une couche distincte ; export natif peut conserver une projection.
- **Sources à rattacher :** DECISIONS M13A §§ relations ; REPORT/VALIDATION M13B. Réexamen demandé explicitement par le propriétaire dans le présent échange.


<a id="adr-034"></a>
### ADR-034 — Divergences de projection et changements manuels

**Identifiant :** ADR-034  
**Statut / origine :** Proposée pour publication ; comportement conservateur retenu dans M13B

- **Décision :** Un WikiLink édité ou supprimé ne modifie pas la relation UUID. Une cible indisponible/ambiguë conserve la relation et la projection existante. Pas d'écrasement d'une liste sans provenance. Si publication retenue, privilégier la régénération explicitement confirmée en cas de divergence ; republication automatique limitée à une provenance vérifiable reste ouverte.
- **Alternatives et compromis :** La synchronisation bidirectionnelle serait complexe et pourrait créer/supprimer des relations involontairement. Le coût est la présence possible d'un lien périmé à signaler.
- **Implémentation et preuves :** Card signale les divergences sans écrire. Renommages automatiques Obsidian et confirmations de régénération non validés.
- **Réexamen lors de l'autonomie :** Adaptateur. Supprimer le besoin de synchroniser deux représentations si l'autonome dérive son graphe de l'UUID ; conserver contrôle lors des exports.
- **Sources à rattacher :** DECISIONS M13A ; REPORT M13B ; recommandation précédente de l'assistant à valider.


<a id="adr-035"></a>
### ADR-035 — Annotations YAML : blocage conservateur

**Identifiant :** ADR-035  
**Statut / origine :** Retenue techniquement · M13A/B ; amélioration ouverte

- **Décision :** Préserver le corps, BOM, fins de ligne et valeurs étrangères. Si les commentaires, ancres ou constructions YAML ne peuvent être conservés de façon sûre, bloquer la conversion plutôt que les supprimer. Ne pas présumer que processFrontMatter conserve les annotations.
- **Alternatives et compromis :** Certains fichiers valides peuvent être refusés, y compris faux positifs conservateurs. La normalisation du YAML n'est pas équivalente à une préservation de syntaxe.
- **Implémentation et preuves :** M13A détecte et bloque des constructions ; pilote M13B teste conservation de valeurs/corps ; comportement de l'éditeur réel Obsidian et annotations à vérifier.
- **Réexamen lors de l'autonomie :** Adaptateur. L'autonome pourra utiliser un éditeur YAML préservant les tokens/CST ou un format interne distinct. Assouplir un blocage uniquement après preuve de conservation ; ne pas sacrifier les annotations.
- **Sources à rattacher :** MIGRATION-PLAN M13A ; VALIDATION M13B. Exemple demandé explicitement par le propriétaire.


<a id="adr-036"></a>
### ADR-036 — Migration explicite, inventaire et revalidation

**Identifiant :** ADR-036  
**Statut / origine :** Retenue techniquement · M13A/B

- **Décision :** Prévisualisation sans écriture, plan validé, sauvegarde vérifiée, journal, revalidation des chemins/identités/empreintes et de la configuration ; bloquer l'application sur inventaire incomplet, note illisible ou conflit selon le contrat. Aucune migration au démarrage ou à l'édition ordinaire.
- **Alternatives et compromis :** La prudence peut bloquer tout un lot et impose un travail explicite ; évite d'appliquer un plan devenu faux. Pas de garantie de transaction globale sur le coffre.
- **Implémentation et preuves :** Pilote isolé M13B : 8 notes converties, 0 au rejeu ; tests d'interruption et concurrence observables. Validation native restante.
- **Réexamen lors de l'autonomie :** Invariant pour les garanties. L'autonome peut utiliser des transactions ou des locks plus forts, et des lots partiels si leur sécurité est démontrée.
- **Sources à rattacher :** MIGRATION-PLAN M13A ; REPORT/VALIDATION M13B.


<a id="adr-037"></a>
### ADR-037 — Restauration : ne pas écraser les modifications ultérieures

**Identifiant :** ADR-037  
**Statut / origine :** Retenue techniquement · M13B

- **Décision :** Reprise basée sur états avant/après exacts. Restauration sur place uniquement si état compatible et sauvegarde intègre ; sinon restauration dans une copie séparée. Ne pas promettre une rétroconversion universelle de données V2 modifiées.
- **Alternatives et compromis :** La restauration peut exiger une fusion humaine ; évite de perdre des créations ou modifications postérieures.
- **Implémentation et preuves :** 8 notes restaurées avec empreintes originales ; tests sur fichiers temporaires ; Obsidian natif non vérifié.
- **Réexamen lors de l'autonomie :** Invariant. Un système autonome peut proposer snapshots et transactions, mais ne doit pas écraser silencieusement les modifications.
- **Sources à rattacher :** REPORT/VALIDATION M13B.


<a id="adr-038"></a>
### ADR-038 — Garde d'activation, niveaux de validation et budget

**Identifiant :** ADR-038  
**Statut / origine :** Retenue techniquement · M12C–M13B

- **Décision :** Différencier tests unitaires, DOM, fichiers réels, intégration native et recette humaine. Les ZIP M13B sont pour coffres jetables ; création V2 et application de migration réservées au pilote. Pas de fusion/main, utilisation réelle V2 ou release avant les validations requises. Garder le seuil m10 de 8 s, sans masquer les régressions.
- **Alternatives et compromis :** Le blocage Electron ProcessSingleton socket() EPERM limite les preuves. Poursuivre les features sur branche isolée sans déclarer la migration prête ; un seul préflight si l'environnement n'a pas changé.
- **Implémentation et preuves :** 552 tests M13B, pilote sur disque ; préflight natif bloqué. Location Enter, premier Workspace, M7/v8, m10 et interopérabilité natifs ouverts.
- **Réexamen lors de l'autonomie :** Adaptateur pour les smokes Obsidian. Pour l'autonome définir des tests d'intégration et budgets propres, comparables et explicites.
- **Sources à rattacher :** VALIDATION M12C/D et M13A/B ; REPORT M13B.


<a id="adr-039"></a>
### ADR-039 — Code humainement maintenable et décisions proportionnées

**Identifiant :** ADR-039  
**Statut / origine :** Validée · instruction persistante

- **Décision :** Noms explicites, indentation cohérente, fonctions courtes, structure simple, commentaires utiles ; éviter code compact ou abstractions inutiles. Ne pas anticiper des problèmes dont la nature est inconnue. Optimiser sur preuves.
- **Alternatives et compromis :** Le code généré rapidement n'est pas automatiquement maintenable ; limiter les refactorings spéculatifs et garder des interfaces simples.
- **Implémentation et preuves :** Convention demandée pour les prompts et milestones ; pas de preuve exhaustive de conformité du dépôt.
- **Réexamen lors de l'autonomie :** Invariant. Le passage autonome n'est pas une excuse pour une réécriture générale.
- **Sources à rattacher :** Instruction du propriétaire depuis les premiers milestones ; réaffirmée après analyse Claude.


<a id="adr-040"></a>
### ADR-040 — Documentation publique, licence et décisions historiques

**Identifiant :** ADR-040  
**Statut / origine :** Validée pour les orientations · à appliquer

- **Décision :** README public court (vision, slogan, fonctionnalités, installation), archiver le README historique. Licence MPL-2.0 retenue, à vérifier dans le dépôt avant publication. Conserver les rapports et ce registre dans le dépôt. La licence réelle et les droits des dépendances/contributions devront être vérifiés avant une exploitation autonome.
- **Alternatives et compromis :** Le README historique est utile aux développeurs mais trop long pour le public. MPL-2.0 représente un choix distinct de l'architecture et du modèle économique.
- **Implémentation et preuves :** Choix MPL-2.0 exprimé le 26 novembre ; application effective non démontrée par M13B. Ce registre est une première version à intégrer.
- **Réexamen lors de l'autonomie :** Réévaluer les implications de distribution, dépendances et contributions avant l'application autonome, sans supposer que les droits d'auteur de tiers appartiennent au projet.
- **Sources à rattacher :** Échanges du 26 novembre (licence et README) ; demande actuelle de registre.

## Arbitrages à suivre en priorité

| ADR | Question | Condition avant changement |
|---|---|---|
| 015–017 | Optimisation M14 | Profilage de l'index réel après M12D, comparaison de mesures et vérification des gardes d'identité/lecture |
| 019 | Portabilité M15 | Inventaire réel de `data.json`, choix de granularité et compatibilité des sauvegardes |
| 030–031 | Catalogue et liaisons natives | API/types Obsidian vérifiés, collision et cohérence des nouvelles notes |
| 033–034 | `tc_related_notes` | Recette Properties, graphe et rétroliens, résolution West/East, renommages, provenance et gestion des changements manuels |
| 035 | Annotations YAML | Preuve de préservation de commentaires/ancres dans l'adaptateur réellement utilisé, sinon maintenir le blocage |
| 036–038 | Activation V2 | Migration, interruption, reprise, restauration natives et acceptation humaine sur coffre isolé |
| 023 | Design | Maquettes originales conservées, comparaison réelle écran par écran ; UX-001 à UX-004 |
| 020 | Templates | Cas réels après stabilisation ; éviter une spécialisation implicite de tout le moteur |

## Modèle de nouvelle entrée

```markdown
### ADR-NNN — Titre

**Identifiant :** ADR-NNN
**Date / milestone :** YYYY-MM-DD / Mxx
**Statut :** Proposée | Validée | Retenue techniquement | Reportée | Remplacée par ADR-...
**Origine :** décision du propriétaire / recommandation / rapport de code

- **Contexte :**
- **Décision :**
- **Alternatives et compromis :**
- **Implémentation et preuves :**
- **Réexamen lors de l'autonomie :** invariant / adaptateur / réévaluer ; condition concrète
- **Sources :** chemin du rapport, commit, test, référence à la décision humaine
```

## Historique du registre

- 2026-11-27 : première reconstitution historique jusqu'à M13B ; 40 décisions.
- À compléter lors de l'intégration au dépôt : vérifier les rapports M0–M11 et M12A–M13B, rattacher les références précises, ajouter les décisions manquantes sans effacer les anciennes. Ne pas considérer les restrictions temporaires d'Obsidian comme des invariants universels.
