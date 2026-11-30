---
"react-data-form": minor
---

Validation asynchrone par champ : un input peut déclarer `validateAsync(value, data)`, qui renvoie un message d'erreur ou `null` (« cet email est-il déjà pris ? »). L'appel est retardé après la dernière frappe (`validateAsyncDelay`, 500 ms par défaut), les réponses périmées sont ignorées, le champ affiche « Vérification… » pendant la vérification (`formInput.validating`, nouvelle clé de traduction `Checking…`) et la soumission attend la vérification en cours.
