# Corrections appliquées

**520209e — scripts de validation.** M6.5 prépare toujours 35 notes dont les mêmes notes paires/impaires échouent ou satisfont le filtre. Les horodatages de mise à jour sont désormais à J−14 et J−1 du même instant. L’assertion de deux personnages récents est conservée. M6 compare le déplacement de chaque membre au déplacement du groupe avec une marge de quatre epsilon machine multipliés par la grandeur des coordonnées. Le déplacement positif reste obligatoire ; la marge ne tolère pas un écart visible en pixels. Le défaut de date est déductible de la fixture. Le cas flottant est documenté dans le rapport M12B. Le succès des smokes complets reste à établir en natif.

**e70bd2c — présentation.** L’Inbox mémorise la partie descriptive d’une ligne selon l’entité immuable, le libellé du type et sa présence sur le board. Les callbacks et cases à cocher restent actifs. La sélection est intersectée avec les IDs visibles lorsqu’ils changent, et conserve sa référence lorsqu’aucun ID ne disparaît. La mesure et le test DOM couvrent mise à jour externe, sélection, ouverture par ID et retrait de ligne. Aucune détection de visibilité, suspension d’abonnement ou modification des services métier.

Les groupes de dates utilisent la distance entre jours du calendrier local. Le lendemain appartient au groupe Upcoming. Les modales sont identifiées par une classe propriétaire commune ; le sélecteur applicable à une modale tierce tc-* a disparu. Les anciennes classes spécifiques à chaque dialogue restent disponibles aux tests et aux styles contextuels. Le CSS distribué a été régénéré.

Aucun changement de seuil pour m10 ou m11-fresh. Aucune correction structurelle du P0, des UUID ou de l’index.
