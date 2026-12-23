---
"react-data-form": minor
---

Changement visible en thème sombre seulement (Brand Assets `ea63868`) : le bouton et le badge `default` sont teintés (voile `--primary` à 45 %, liseré plein, texte clair) au lieu d'être pleins, et le bouton `destructive` prend un liseré `--destructive` à 40 %. Le thème clair ne change pas. Si vous recolorez un bouton ou un badge `default` par `className` (`bg-*`, `text-*`), ajoutez les classes `dark:` correspondantes. Si votre thème sombre passe par la classe `.dark`, vérifiez que votre feuille déclare `@custom-variant dark (&:is(.dark *));` : sans elle, les classes `dark:` suivent le réglage du système.
