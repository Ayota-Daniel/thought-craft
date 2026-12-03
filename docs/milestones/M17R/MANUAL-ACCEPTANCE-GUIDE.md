# M17R — Recette humaine courte

Durée estimée : 20 à 30 minutes. Tout le reste de la recette est automatisé et consigné dans [NATIVE-ACCEPTANCE](NATIVE-ACCEPTANCE.md). Cette partie demande un regard humain : compréhension, lisibilité, thèmes, saisie IME, et les vraies fenêtres de fichiers.

## Préparation (une commande par coffre)

Depuis le worktree M17R, préparer deux coffres neufs avec l'archive standard, puis les ouvrir. Chaque coffre s'ouvre avec un profil privé sous `.artifacts/manual-profiles/` : ton profil et tes coffres personnels ne sont pas utilisés.

```bash
THOUGHTCRAFT_RECIPE_ARCHIVES=Thoughtcraft-M17R node scripts/m16-recette.mjs prepare .artifacts/M17R
```

```bash
node scripts/open-fixture.mjs run-XXXXXX historical-v1
```

```bash
node scripts/open-fixture.mjs run-XXXXXX historical-mixed
```

Remplacer `run-XXXXXX` par l'identifiant affiché par la première commande. Fermer chaque fenêtre à la fin.

## Parcours à juger

Noter pour chaque point : **OK**, **gêne** (avec une phrase) ou **bloquant**.

1. **Premier contact.** Ouvrir *Manage workspaces → Workspace templates…*, choisir *Game Design*. Le résumé, le nom du Workspace et le bouton d'aperçu suffisent-ils pour comprendre ce qui va être créé ? *Advanced options* reste-t-il discret ?
2. **Conflits.** Installer *Game Design* une deuxième fois. Les choix « Reuse the existing type » et « Create an independent variant » sont-ils compréhensibles sans connaître le modèle ? Le nom proposé pour une variante est-il clair ?
3. **Open Workspace.** Après la création, le bouton mène-t-il au bon endroit ? Inbox et Brainstorm affichent-ils le nouveau Workspace ?
4. **Type partagé.** Dans *Manage entity types*, ouvrir *Item*. L'avis « Shared definition » et la confirmation sont-ils clairs ? Vérifier qu'**Entrée** sur la confirmation annule.
5. **Thèmes.** Refaire 1 et 4 avec le thème clair, le thème sombre et un thème communautaire si tu en utilises un. Les encadrés d'avertissement restent-ils lisibles ?
6. **Clavier et IME.** Dans le nom du Workspace et dans *Save as template*, saisir un texte avec une méthode de composition (accents morts, ou IME japonaise ou chinoise si disponible). Valider la composition avec **Entrée** ne doit pas déclencher l'aperçu avant la fin de la saisie. **Échap** ferme la fenêtre.
7. **Vraie fenêtre de téléchargement.** Choisir un template et cliquer sur **Export JSON**. Noter ce que fait Obsidian : boîte d'enregistrement, ou fichier directement dans `~/Downloads`. Le fichier doit être lisible et ne contenir aucun titre de note.
8. **Vraie fenêtre d'import.** Dans le deuxième coffre, utiliser **Import template JSON** avec le fichier exporté, via le sélecteur de fichiers du système. Installer le template, puis vérifier la structure.
9. **Retrait.** Retirer le template importé avec *Remove from catalogue…*. Le message est-il rassurant sur les Workspaces et les notes ?
10. **Workspace vide.** *+ Create workspace* crée-t-il toujours un Workspace vide, sans détour par les templates ?

## À renvoyer

Les réponses aux 10 points, le thème utilisé et, en cas de gêne, une capture. Aucune autre commande n'est nécessaire.
