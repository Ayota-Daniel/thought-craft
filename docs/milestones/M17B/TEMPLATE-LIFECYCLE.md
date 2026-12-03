# Utiliser et partager les templates

*Guide utilisateur, à jour pour M17R. L'historique de la version M17B se trouve dans Git.*

Ouvrir **Manage workspaces → Workspace templates…**, ou la commande **Manage workspace templates** dans la palette. Le bouton **+ Create workspace** permet toujours de créer un Workspace vide, sans template. La capture d'idées ne demande aucune configuration.

## Créer un Workspace depuis un template

1. Choisir un template. Son résumé liste les types, les relations, les collections et les capacités spécialisées. Le JSON complet reste replié sous **Template JSON**.
2. Saisir le nom du Workspace. **Entrée** ou **Preview Workspace** affiche l'aperçu, sans rien enregistrer.
3. Si certains types existent déjà, la section **Types that already exist** demande un choix pour chacun :
   - **Reuse the existing type** : le Workspace partage la définition globale existante.
   - **Create an independent variant** : un type distinct, utilisé par ce seul Workspace. Son nom par défaut ajoute le nom du template, par exemple « Hypothesis — Scientific Research ». Le nom, l'identifiant et le dossier restent modifiables.
4. Les identifiants, dossiers et clés Markdown des nouveaux types se trouvent sous **Advanced options**, replié par défaut. Les valeurs proposées conviennent à la plupart des coffres.
5. Vérifier l'aperçu, puis cliquer sur **Create Workspace**. Aucune note n'est créée ni modifiée.
6. **Open Workspace** sélectionne le nouveau Workspace et ouvre ses collections, son environnement Story ou son Inbox. Cette sélection est une action distincte de la création. Si elle échoue, le Workspace existe tout de même : le sélectionner dans le menu des Workspaces.

Si la configuration change entre l'aperçu et la création, la création est refusée. Il faut alors refaire l'aperçu.

## Types partagés

Les types sont globaux. Un type réutilisé par plusieurs Workspaces a une seule définition.

- *Manage entity types* indique les Workspaces actifs qui l'utilisent.
- Quand il y en a plusieurs, toute modification (nom, dossier, propriétés, retrait) demande une confirmation qui les nomme. Le bouton **Cancel** a le focus : **Entrée** n'applique jamais la modification par accident.
- La modification concerne aussi les notes de ce type rangées dans des Workspaces retirés.
- Si le type ou la liste de ses Workspaces change pendant la confirmation, celle-ci est invalidée et il faut recommencer.

Pour modifier un seul Workspace, utiliser une variante indépendante.

## Importer, enregistrer et partager

- **Importer.** **Import template JSON** lit le fichier, le valide et affiche un aperçu. La confirmation l'ajoute au catalogue local. La création d'un Workspace reste une action séparée.
- **Enregistrer un Workspace.** Sélectionner le Workspace dans son gestionnaire, ouvrir les templates, saisir un nom et une version, puis **Preview saved template**. Vérifier les libellés, descriptions, dossiers et valeurs par défaut avant de partager.
- **Types natifs.** Idea, Scene, Character et les autres types natifs sont enregistrés comme des références : le coffre qui installe le template garde ses propres définitions. L'aperçu nomme les personnalisations locales qui ne sont pas incluses (nom ou propriétés ajoutées). L'installation ailleurs peut tout de même demander de résoudre des types déjà présents.
- **Exporter.** Choisir l'entrée et cliquer sur **Export JSON**. Le fichier contient la structure seulement : aucune note, aucun identifiant de note, aucune disposition Brainstorm, aucune préférence locale.
- **Mettre à jour.** Reprendre le même nom avec une version supérieure. Un Workspace déjà créé n'est jamais modifié par une nouvelle version du template.
- **Retirer du catalogue.** **Remove from catalogue…** place le fichier du template personnel ou communautaire dans la corbeille, selon le réglage de corbeille d'Obsidian, après confirmation. Le retrait est refusé si le fichier a changé depuis l'affichage du catalogue. Les templates officiels ne peuvent pas être retirés. Les Workspaces et les notes ne sont pas touchés.

Si une fenêtre Thoughtcraft ne s'ouvre pas et qu'une notification demande de ramener Obsidian au premier plan, cliquer dans la fenêtre d'Obsidian puis relancer la commande.
