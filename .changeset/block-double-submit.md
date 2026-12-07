---
"react-data-form": patch
---

Une soumission qui arrive pendant qu'une autre est encore en cours (double clic, Entrée répétée) est ignorée : `onSubmit` n'est appelé qu'une fois, et le bouton submit reste désactivé avec `aria-busy` pendant l'envoi.
