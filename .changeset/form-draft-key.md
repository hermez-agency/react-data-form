---
"react-data-form": minor
---

Brouillon automatique : avec `draftKey` sur le formulaire, la saisie est gardée en `localStorage` après une courte pause (`draftDelay`, 1 s par défaut). Au retour, `FormElement` propose de restaurer ou d'abandonner le brouillon (`draft` dans le retour de `useForm`). Il est supprimé après un envoi réussi et par `reset()`. Les champs `password`, ou marqués `sensitive: true`, ne sont jamais stockés.
