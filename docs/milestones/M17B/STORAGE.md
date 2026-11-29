# Stockage et portabilité

| Élément | Emplacement |
| --- | --- |
| Templates officiels | JSON inclus au build |
| Templates personnels | `Thoughtcraft/templates/personal/template-<id>.json` |
| Templates communautaires | `Thoughtcraft/templates/community/template-<id>.json` |
| Workspaces effectifs et types | `data.json` historique ou section `creative` de `project.json` en mode portable |
| Préférences de sélection | Stockage technique existant |
| Notes | Markdown V1 et V2 |

Le catalogue se lit à l'ouverture de son gestionnaire. Son évolution est indépendante de `project.json`, de ses sauvegardes et de son transfert. Sauvegarder séparément le dossier du catalogue pour garder aussi les fichiers templates.

Les Workspaces ajoutent les champs facultatifs `collections`, `template` (ID et version) et `introduction`. Les formes historiques ont la même sémantique sans ces champs. La migration créative portable existante transporte les lignes Workspace, y compris ces champs. Le schéma du document portable reste v1 et la configuration historique reste v8. Le format autonome des fichiers templates a sa propre version.

L'installation affecte un seul fichier créatif. Elle laisse la sélection courante en place pour éviter d'inclure une deuxième écriture technique dans la confirmation. ConfigurationStore effectue une comparaison des instantanés avant écriture, s'appuie sur le mécanisme de remplacement de l'hôte et relit les octets avant de publier. Il ne garantit pas de transaction globale entre appareils, sauvegarde ou OS. Les builds standard et pilote gardent les restrictions de M16R.
