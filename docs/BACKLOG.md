# Backlog produit

Pistes retenues mais non planifiées. Chaque entrée indique son origine et ce qui doit être décidé avant de l'engager. Le backlog visuel reste dans [design/VISUAL-BACKLOG.md](design/VISUAL-BACKLOG.md).

## Templates

### Export facultatif des personnalisations des types natifs

- **Origine.** M17C P1-1, puis mandat M17R. Depuis M17R, *Save as template* exporte les types natifs (Idea, Scene…) comme références `useBuiltin`. Le coffre d'arrivée garde ses propres définitions, ce qui rend l'installation possible quel que soit le dossier de capture. En contrepartie, un nom ou des propriétés ajoutés à un type natif ne voyagent pas. L'aperçu le signale.
- **Piste.** Proposer, à l'enregistrement, d'inclure ces personnalisations. À l'installation, afficher les différences avec la définition locale et demander une résolution explicite : ignorer, ajouter les propriétés manquantes, ou refuser. Jamais d'écrasement automatique (décision M17A n° 6).
- **À décider.**
  - L'extension du format JSON v1, qui demande une décision ADR et un cas concret.
  - Le traitement des clés Markdown déjà utilisées par des notes.
  - Le cas des identités réservées par Story.
- **Ne pas implémenter** sans validation du propriétaire.
