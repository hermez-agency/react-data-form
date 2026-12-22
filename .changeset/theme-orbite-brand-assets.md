---
"react-data-form": minor
---

Changements visibles : le thème par défaut (`react-data-form/styles.css`) et les composants suivent le thème « Orbite » de Brand Assets. Les variables que vous déclarez vous-même gardent la priorité.

- Couleurs : neutres froids bleutés (clair `#f5f7fb`, sombre `#05070d`), orange `#c2410c` en clair, `--destructive` `#b81f2f` et `--warning` `#a34a08` (contraste), couleurs d'état `success`, `info` et `glory` avec leurs `-foreground` (nouveaux tokens `--success-foreground`, `--info-foreground`, `--glory-foreground`, `--warning-foreground`), palette `chart-*` revue, ombres bleutées.
- Rayon : `--radius` passe de `0.75rem` à `0.375rem`, et tous les contrôles le prennent tel quel (`rounded-lg`) : boutons de toutes tailles, champs, zone de texte, déclencheur de sélection, bascule ; la case à cocher prend `rounded-sm`. Les boutons ne sont plus en pilule, et les badges sont moins arrondis.
- Titres : Space Grotesk (à charger vous-même), interlettrage `-0.03em`.
- Séparateurs et curseur : la feuille déclare les variantes `data-horizontal:` et `data-vertical:`, sans lesquelles les séparateurs étaient invisibles. Sans ce fichier ni `shadcn/tailwind.css`, déclarez-les (voir le README).
- Survols `destructive` (bouton et badge) et `warning` (badge) à 15 % ; case à cocher et libellé désactivés grisés.
- Barres de défilement fines, de la couleur des bordures, sur une piste transparente.
