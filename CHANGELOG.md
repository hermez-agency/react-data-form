# react-data-form

## 0.8.0

### Minor Changes

- 957620c: Changements visibles : le thème par défaut (`react-data-form/styles.css`) et les composants suivent le thème « Orbite » de Brand Assets. Les variables que vous déclarez vous-même gardent la priorité.

  - Couleurs : neutres froids bleutés (clair `#f5f7fb`, sombre `#05070d`), orange `#c2410c` en clair, `--destructive` `#b81f2f` et `--warning` `#a34a08` (contraste), couleurs d'état `success`, `info` et `glory` avec leurs `-foreground` (nouveaux tokens `--success-foreground`, `--info-foreground`, `--glory-foreground`, `--warning-foreground`), palette `chart-*` revue, ombres bleutées.
  - Rayon : `--radius` passe de `0.75rem` à `0.375rem`, et tous les contrôles le prennent tel quel (`rounded-lg`) : boutons de toutes tailles, champs, zone de texte, déclencheur de sélection, bascule ; la case à cocher prend `rounded-sm`. Les boutons ne sont plus en pilule, et les badges sont moins arrondis.
  - Titres : Space Grotesk (à charger vous-même), interlettrage `-0.03em`.
  - Séparateurs et curseur : la feuille déclare les variantes `data-horizontal:` et `data-vertical:`, sans lesquelles les séparateurs étaient invisibles. Sans ce fichier ni `shadcn/tailwind.css`, déclarez-les (voir le README).
  - Survols `destructive` (bouton et badge) et `warning` (badge) à 15 % ; case à cocher et libellé désactivés grisés.
  - Barres de défilement fines, de la couleur des bordures, sur une piste transparente.

- 6a41348: Changement visible en thème sombre seulement (Brand Assets `ea63868`) : le bouton et le badge `default` sont teintés (voile `--primary` à 45 %, liseré plein, texte clair) au lieu d'être pleins, et le bouton `destructive` prend un liseré `--destructive` à 40 %. Le thème clair ne change pas. Si vous recolorez un bouton ou un badge `default` par `className` (`bg-*`, `text-*`), ajoutez les classes `dark:` correspondantes. Si votre thème sombre passe par la classe `.dark`, vérifiez que votre feuille déclare `@custom-variant dark (&:is(.dark *));` : sans elle, les classes `dark:` suivent le réglage du système.

## 0.7.0

### Minor Changes

- a6ecd8b: Brouillon automatique : avec `draftKey` sur le formulaire, la saisie est gardée en `localStorage` après une courte pause (`draftDelay`, 1 s par défaut). Au retour, `FormElement` propose de restaurer ou d'abandonner le brouillon (`draft` dans le retour de `useForm`). Il est supprimé après un envoi réussi et par `reset()`. Les champs `password`, ou marqués `sensitive: true`, ne sont jamais stockés.
- 7368aeb: Validation asynchrone par champ : un input peut déclarer `validateAsync(value, data)`, qui renvoie un message d'erreur ou `null` (« cet email est-il déjà pris ? »). L'appel est retardé après la dernière frappe (`validateAsyncDelay`, 500 ms par défaut), les réponses périmées sont ignorées, le champ affiche « Vérification… » pendant la vérification (`formInput.validating`, nouvelle clé de traduction `Checking…`) et la soumission attend la vérification en cours.
- d3384f3: Sécurité (XSS) : le Wysiwyg nettoie aussi la valeur qu'il émet, en plus de la valeur initiale, du HTML collé et de l'affichage en lecture (`WysiwygReader`). Les balises `<script>`, les attributs `on*` et les liens `javascript:` n'arrivent donc plus dans les données du formulaire. Le nettoyage passe par un nouveau port optionnel `sanitizeHtml` de `configurePorts` : une fonction le remplace (DOMPurify, par exemple), `false` le désactive. Conséquence visible : les classes de style que l'éditeur ajoute aux liens et aux images ne figurent plus dans la valeur émise.

### Patch Changes

- 866d2ab: Une soumission qui arrive pendant qu'une autre est encore en cours (double clic, Entrée répétée) est ignorée : `onSubmit` n'est appelé qu'une fois, et le bouton submit reste désactivé avec `aria-busy` pendant l'envoi.

## 0.6.0

### Minor Changes

- 17a47ed: Validation pendant la frappe : l'option `validateOnChange` d'un formulaire (ou d'un champ) vaut `true` (pause de 1 s) ou un nombre de millisecondes ; `false` sur un champ l'exclut. Après la pause, seul le champ modifié est validé, avec les champs qui le nomment dans `dependsOn` (nouveau) et qui ont déjà été modifiés ou montrent une erreur. Un champ jamais modifié n'affiche pas d'erreur, et une erreur disparaît dès que le champ redevient valide, sans attendre la pause. Un `validator` peut renvoyer une promesse (« ce nom est-il libre ? ») : elle est attendue, et une réponse arrivée après une frappe plus récente est ignorée. La validation complète à l'envoi ne change pas (elle n'attend pas les validateurs asynchrones). Les violations renvoyées par le serveur à l'envoi restent sous leur champ et s'effacent maintenant dès que ce champ est modifié.

## 0.5.0

### Minor Changes

- 1593893: Feuille de style alignée sur le design system Brand Assets (PR #16) : `--heading-weight` passe à 600, `--heading-tracking` à `-0.02em`, le token `--shadow-glow` est supprimé, et les champs livrés utilisent des transitions nommées au lieu de `transition-all`.

### Patch Changes

- 2dcb25f: Les classes des composants `Checkbox`, `Field`, `FieldDescription` et `ItemMedia` ne placent plus de `:has()` avant l'élément qu'elles stylent. `group-has-disabled/field`, `group-has-data-horizontal/field` et `group-has-data-[slot=item-description]/item` sont réécrites avec la classe elle-même comme sujet (`:where([data-slot=field]):has(…) .classe`), et `has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px` devient « la case n'est pas seule parmi les cases et le contenu du champ » (`:nth-child(n+2 of …)` / `:nth-last-child(n+2 of …)`, sans `:has()` ni `~`). Avec les anciennes formes, Chrome ne pouvait pas savoir quels éléments un changement concernait : chaque élément inséré sous `<body>` (le portail d'une fenêtre) restylait toute la page, ce qui ralentissait l'ouverture et la fermeture des fenêtres sur les grandes pages. Le rendu est inchangé ; un test vérifie que la feuille générée par Tailwind ne contient plus ces formes ni de `~` vers « n'importe quel slot ».
- 6f55708: `FormArrayInputController` : modifier un bloc ne modifie plus que ce bloc. Les blocs sont affichés triés par `identifierKey` (`order`), mais la modification était écrite à la position affichée dans le tableau non trié : dès que l'ordre stocké différait de l'ordre du tableau (données API non triées, ordre changé avec le champ `#`), un autre bloc était écrasé et le bloc édité dupliqué. Le bloc modifié est désormais retrouvé par son `id`, à défaut son `@id`, à défaut sa position dans le tableau source.

  Modifier un bloc après avoir changé son ordre ne lui rend plus l'ancien ordre : celui-ci est porté par l'en-tête du bloc, et le corps du bloc n'écrase plus l'ordre réindexé.

## 0.4.0

### Minor Changes

- 87d0b1d: Champs conditionnels : `hidden` reçoit désormais les données du formulaire et le formulaire lui-même, `hidden(data, form)`, typés par `Data` (`FormInputInterface` prend un second paramètre de type `Data`). Un champ peut ainsi n'apparaître que selon la valeur d'un autre (« Société » seulement si « Type = pro ») ; les fonctions sans argument restent acceptées. Un champ masqué n'est plus validé du tout par `validateForm` (`required`, `min`, `max` et `validator`), ni comme sous-formulaire. Sa valeur est retirée des données envoyées à la soumission, sauf avec la nouvelle option `keepHiddenValue: true` ; un champ de `type: "hidden"` est toujours envoyé. `getDataFromForm` accepte l'option `{ withoutHiddenValues: true }` pour obtenir ces données.
- edb9727: `EMOJI_LIST` n'est plus exporté par `react-data-form`. Cet export forçait `dist/index.js` à importer statiquement les 15,5 Ko d'emojis (4,1 Ko gzip), si bien que le chargement à la demande d'`IconInputController` ne servait à rien : toute application les téléchargeait au démarrage. Ils ne sont plus chargés qu'à l'ouverture du sélecteur. `IconInputController` n'en a pas besoin : il charge lui-même la liste. Une application qui importait `EMOJI_LIST` doit embarquer sa propre liste.

  Le paquet ne publie plus de sourcemaps (`*.js.map`, `*.d.ts.map`) : elles représentaient plus de la moitié de `dist/` et renvoyaient vers `src/`, qui n'est pas publié.

- fe777c8: `FormArrayInputController` : les blocs se réordonnent sans glisser-déposer HTML5. Chaque en-tête porte des boutons « Monter » / « Descendre » (`Move up`, `Move down`, traduits dans `fr`), désactivés aux extrémités ; la poignée (`draggable`) devient focusable (`role="button"`) et déplace son bloc aux flèches ↑/↓, et suit le doigt sur écran tactile (Pointer Events). Le focus suit le bloc déplacé. Tout déplacement réindexe `identifierKey` de 0 à n-1, sans doublon : le champ `#` place désormais le bloc à la position saisie, validée à la perte de focus ou sur Entrée (`BlockOrderInput`), au lieu d'écrire la valeur brute à chaque frappe.
- 6f4266f: État « modifié » : le contexte de `useForm` expose `isDirty`, vrai dès que les valeurs diffèrent (comparaison profonde) de celles avec lesquelles le formulaire a été construit, chargé par `asyncData`/`getData` ou soumis avec succès, et `reset()`, qui remet ces valeurs et efface les violations. La nouvelle option `warnOnLeave: true` pose un `beforeunload` tant que le formulaire est modifié. Après une soumission réussie, `form.originalData` reçoit les données enregistrées, fusionnées sur l'enregistrement précédent (son id est conservé). `upsertForm` accepte l'option `keepOriginalData`.
- 5ba7fc3: Retour après une soumission : quand la validation échoue, `FormErrors` affiche `label.error` (traduit) avec `role="alert"`, puis fait défiler jusqu'au premier champ en erreur, dans l'ordre d'affichage, et lui donne le focus. Après un envoi réussi, `label.success` s'affiche dans une zone `aria-live="polite"`, vidée dès qu'une valeur change ; `showSuccess: false` (par formulaire ou via `setFormConfig`) la masque pour les applications qui affichent leur propre toast. Le contexte expose `submitResult` (`{ status: "success" | "error" }`), et chaque champ en erreur porte `data-invalid`.
- bf523d8: Formulaire simple : la soumission ne démonte plus le formulaire. Pendant l'envoi, les champs et les valeurs restent affichés et le bouton de soumission est désactivé, avec `aria-busy` et un petit loader. Le loader plein écran reste réservé au chargement initial (`ready === false`).
- 36e118c: Nouvelle entrée `react-data-form/hydra` : `createFormFromHydraClass(doc, classIri, options)` produit un `FormInterface` depuis la documentation Hydra d'API Platform (`/api/docs.jsonld`, termes préfixés `hydra:` ou non). `xsd:`/`xmls:` `string` → `DefaultInputController`, `integer`/`decimal`/`float`/`double` → `NumberInputController`, `dateTime`/`date` → `DatePickerInputController`, `boolean` → `SwitchInputController` ; une relation vers une autre classe → `SelectSearchInputController` (`MultiSelectSearchInputController` pour une collection), dont la recherche passe par `options.onSearch(query, relation)`. `hydra:title` donne le libellé, `hydra:required` → `required`, une propriété non `hydra:writeable` est en `readonly`, et ni lisible ni modifiable elle est exclue. `options.inputs` surcharge un champ, ou l'exclut avec `false`.
- 411ef3a: Textes anglais par défaut et nouvelle entrée `react-data-form/i18n`.

  - Sans dictionnaire, plus aucune clé technique à l'écran : les libellés de `FormArrayInputController` et de `AddFormBlockDialog` sont désormais du texte anglais, qui sert aussi de clé de traduction. Les applications qui traduisaient les anciennes clés doivent renommer : `form.array.add` et `form.array.add.title` → `Add a block`, `form.array.add.description` → `Pick the shape this entry takes.`, `drag` → `Drag`, `order` → `Order`, `collapse` → `Collapse the block`, `expand` → `Expand the block`, `remove` → `Remove`.
  - Les libellés qui servaient de clé en français passent en anglais : `Afficher le mot de passe` → `Show password`, `Masquer le mot de passe` → `Hide password`, `Effacer la recherche` → `Clear search`, `Date de fin` → `End date`.
  - Le bouton de soumission par défaut affiche `Create` (action `create`) ou `Save` (autres actions) au lieu de l'action brute ; `label.submit` reste prioritaire.
  - `react-data-form/i18n` exporte `translationKeys` (toutes les clés que la librairie fait passer par `react-mini-i18n`, `label.success` et `label.error` par défaut compris) et `fr`, un dictionnaire français qui couvre exactement ces clés : `setTranslation({ ...fr, ...vosClés })`.

- 25df4b0: i18n : tous les libellés visibles ou lus par un lecteur d'écran passent par `translate` (ou `Trans`), avec une clé anglaise lisible telle quelle. Un test vérifie qu'aucune chaîne française ne reste dans `src/` hors commentaires (le module media, qui a son propre chantier, est exclu).

  Les clés françaises de `PasswordInputController`, `SearchInputController` et `DateRangeInputController` sont déjà renommées en anglais (`Show password`, `Hide password`, `Clear search`, `End date`) : voir le changeset `i18n-default-english-fr`.

  Libellés en dur désormais traduisibles (nouvelles clés) :

  - `TextAreaInputController` : placeholder par défaut `Your message...` (au lieu de « Votre message... » en dur) ; un `placeholder` fourni passe aussi par `translate`.
  - `SelectTimeInputController` : `15 minutes`, `30 minutes`, `45 minutes`, `1 hour`, `2 hours` … `10 hours`, `1 day` (au lieu de « 1 heure », « 2 heures »… « 1 jour »).
  - `IaImageInputController` : `Click or drop an image` (et le `placeholder` fourni), `The AI will analyze this image to fill in the form`, `PDF document`.
  - `IconInputController` : `Pick an emoji`, `Change emoji`, `Remove emoji`.
  - `DurationInputController` : `Hours`, `Minutes`.
  - `SelectInputController` : placeholder `Select` (`Select...` passait déjà par `Trans`).
  - `Dialog` : `Close` (au lieu de « Fermer »).
  - `CommandDialog` : titre et description par défaut `Command palette`, `Search for an action to run…`.
  - Éditeur WYSIWYG : `Bold (⌘B)`, `Italic (⌘I)`, `Inline code (⌘E)`, `Paragraph`, `Insert link (⌘K)`, `Add a link`, `Enter the link URL`, `URL`, `Add the link`, `Undo (⌘Z)`, `Redo (⌘⇧Z)`, `Start writing something great…`.

  Sans dictionnaire, ces libellés s'affichent désormais en anglais.

  Toutes ces nouvelles clés sont ajoutées à `translationKeys` et traduites dans le dictionnaire `fr` de `react-data-form/i18n`.

- c938d2c: `MediaObjectInputController` : nouvelle option `deleteOn: "immediate" | "never"`, une seule politique pour la croix, le choix d'un nouveau fichier et l'éditeur d'image. Par défaut (`"never"`), rien de ce qui est déjà stocké n'est touché avant l'enregistrement du formulaire : la croix détache seulement le média (plus de `port.remove`), un nouveau fichier crée un nouveau média, et l'éditeur d'image envoie l'image retouchée comme un nouveau média au lieu d'appeler `port.replace` ; le nettoyage des médias orphelins revient à l'API. Avec `"immediate"`, la croix demande une confirmation puis appelle `port.remove`, un nouveau fichier supprime celui qu'il remplace, et l'éditeur remplace le fichier sur place. Les éléments de `MediaObjectGalleryInputController` utilisent toujours `"immediate"` (avec confirmation). Nouveaux libellés : `deleteConfirmTitle`, `deleteConfirmDescription`, `deleteConfirm`, `deleteCancel`.
- 6d529bc: `ImageEditor` lit ses textes dans les labels de `MediaObjectProvider` : nouvelles clés `editorTitle`, `editorDescription`, `editorZoom`, `editorRotation`, `editorRotateLeft`, `editorRotateRight`, `editorCancel` et `editorSave` (anglais par défaut). Un échec de l'éditeur passe par `port.onError` avec `labels.editFailed` au lieu d'un toast sonner, et `sonner` sort des dépendances. `ImageEditor` doit donc être rendu sous un `MediaObjectProvider`.
- 0f0689d: `react` et `react-dom` passent en peer `^19.0.0` (au lieu de `^18.3.0 || ^19.0.0`). La librairie n'a jamais fonctionné sous React 18 : le cœur lit ses contextes avec `use()` et les rend comme leur propre provider, et les composants de `src/ui/` reçoivent `ref` en simple prop — trois API de React 19. Une application React 18.3 l'installait sans avertissement puis plantait au premier rendu (`use is not a function`) ; elle est désormais signalée dès l'installation. Pour utiliser la librairie, passez à React 19.
- 943bea0: `required: true` est désormais validé : `validateForm` ajoute la violation traduisible « This field is required » à un champ requis vide (`undefined`, `null`, `""`, `[]`), quel que soit son contrôleur, et la soumission est bloquée. `false` et `0` ne sont pas considérés comme vides. Les champs masqués (`type: "hidden"`, `hidden()` vrai), les `generatedValue` et les champs hors du groupe/étape courant ne sont pas contrôlés. Le `validator` d'un champ requis vide n'est pas exécuté.
- 735067c: `SelectInputController` : un champ non `required` propose en tête de liste une option vide traduisible (`None`) qui remet la valeur à `null` — sauf si `valueOptions` contient déjà une option de valeur `""` ou `null`. Une valeur absente de `valueOptions` (option retirée depuis, taux de TVA historique…) n'affiche plus le placeholder : elle est rendue telle quelle, ou via le port `iriLabel` si c'est une IRI, suivie de la mention traduisible `Current value`, dans le déclencheur, dans la liste et en lecture seule. Elle reste proposée dans la liste après avoir choisi une autre option. Les variantes à décorateur propre (`SelectCardInputController`, `SelectButtonInputController`, `SelectRadioInputController`) ne changent pas.
- 0b95480: Deux nouveaux contrôleurs. `SliderInputController` : curseur entre `min` et `max` (0 et 100 par défaut), au pas de `step` (1 par défaut), valeur affichée à côté ; `range: true` donne deux poignées et une valeur `[début, fin]`, nommées `Minimum` et `Maximum` (traduisibles). `ColorInputController` : `<input type="color">` doublé d'un champ de code hexadécimal (libellé traduisible `Hexadecimal code`), qui accepte `#abc` comme `#aabbcc` et enregistre toujours `#aabbcc` ; `valueOptions` ajoute une palette de couleurs proposées. En lecture seule, le curseur affiche sa valeur en texte, la couleur une pastille suivie de son code. Le libellé d'un champ porte désormais l'id `<id du champ>-label`, que le curseur référence.
- 3dad408: Formulaire par étapes : le clic sur Next ne démonte plus le formulaire. Pendant une validation asynchrone (`onNextStep`), le formulaire et les valeurs restent affichés et le bouton Next (ou Finish) est désactivé avec un petit loader.
- 6a453e7: La soumission d'un formulaire valide désormais ses sous-formulaires : les `validator` et `required` des champs d'un input `form` (`FormInputController`) et de chaque bloc d'un `FormArrayInputController` bloquent l'envoi, et leurs violations s'affichent sous les bons champs. Un bloc replié invalide est ouvert pour montrer ses violations. `useForm` expose `validate()` et `registerSubForm(validate)`, et `FormInputController` accepte `validateOnMount`. Un sous-formulaire rend un `<fieldset>` au lieu d'un `<form>` imbriqué dans celui du parent.
- 726782d: `useForm` affiche les erreurs renvoyées par l'API : quand `form.onSubmit` ou le `onSubmit` du hook rejette avec un objet portant `violations` (forme `ApiJsonLdError`), les violations sont posées sous leurs champs (ou en tête de formulaire via `form.errors`) par `addErrorFromViolations`, le chargement s'arrête et `onSubmit()` résout à `undefined`. La nouvelle option `onError(error, form)` reçoit l'erreur d'origine (pour un toast) ; une erreur sans violations et sans `onError` est relancée. `setFormConfig({ extractViolations })` lit d'autres formats (`error.response.data`, `error.body`, FastAPI, Django…) ; `setFormConfig` accepte désormais une configuration partielle. Les erreurs de formulaire posées par un envoi raté sont effacées au suivant. `addErrorFromViolations` est générique sur `Data` et ne mute plus les champs du formulaire reçu.
- ef4b6af: Typage : un contrôleur typé sur sa propre interface de champ (`FC<InputControllerInterface<MonInput>>`) s'affecte à `controller` sans `as any` (`InputControllerComponentInterface` devient `FC<InputControllerInterface<any>>`). `inputs` est désormais clé par les champs de `Data` (nouveau type `FormInputsInterface<Data>`) : chaque champ est typé par sa valeur (`FormInputInterface<Data[K]>`), un chemin pointé (`"address.city"`) atteint un champ imbriqué, et un nom inconnu est signalé quand `Data` est donné (`FormInterface<User>`, `createStepForm<User>`) — sans `Data`, tout nom reste accepté. `createStepForm<Data>` et les types d'étapes (`FormStep`, `FormStepOption`, `FormWithSteps`, `FormWithStepsBuild`) deviennent génériques : `onNextStep` reçoit un `form.data` typé ; `Data` n'est jamais déduit du `data` partiel. Un `validator` peut ne rien renvoyer (seule l'exception compte), le `onChange` de `useForm` reçoit le formulaire construit (`FormBuiltInterface<Data>`), et `useFormContext()` appelé hors d'un `FormProvider` lève une erreur explicite au lieu de planter plus loin.

### Patch Changes

- d381a9a: `ArrayInputController` : Entrée ajoute la valeur sans plus soumettre tout le formulaire (`preventDefault`), et le champ de saisie, désormais contrôlé, se vide après l'ajout. Ajout et retrait sont de vrais `<button type="button">`, focusables au clavier, avec un `aria-label` traduisible (`Add`, `Remove {{value}}`) ; le message « Minimum {{min}} characters » passe aussi par `translate`. En `readonly`, seuls les tags sont affichés, et la liste suit désormais `formInput.value`.
- 49352a1: `useForm` : si `asyncData` (ou `form.getData`) rejette (404, 403, réseau…), le chargement s'arrête au lieu de tourner indéfiniment et la promesse rejetée n'est plus laissée sans gestion. `ready` passe à `true`, le contexte expose l'erreur dans `loadError`, le nouveau callback `onLoadError(error)` est appelé, et le formulaire porte l'erreur traduisible `Unable to load the data`. `FormDecorator` affiche alors cette erreur à la place des champs, pour ne pas proposer d'envoyer un formulaire vide.
- ee2382f: `ComboboxMulti` (donc `SelectSearchInputController`, `MultiSelectSearchInputController` et les champs relationnels) : si `onSearch` rejette, le loader s'arrête et le message traduisible `Unable to load the options.` s'affiche à la place de « Nothing found » ; la recherche est relancée à la prochaine ouverture. Vider la recherche relance `onSearch("")`. En lecture seule, chaque valeur est rendue en badge avec son libellé, ou via le port `iriLabel` pour une IRI sans option, au lieu d'un champ vide. `{{count}} selected` et `Search...` passent par la traduction, et la liste des options suit la sélection sans remontage.
- 7f234ae: `DateInputController` traite la valeur comme un jour local, sans passer par UTC : une valeur à minuit heure locale (`2026-10-23T00:00:00+02:00`, celle que produit `DatePickerInputController`) ou `2026-10-23` s'affiche au 23 quel que soit le fuseau, au lieu du 22 en France. La valeur émise est l'ISO de minuit local (`formatISO`), le même format que `DatePickerInputController`. En lecture seule, seule la date est affichée (plus d'heure). Le contrôleur ne mute plus `formInput.type`.
- 9d30a85: `createDateRangeFormInput` : une fin antérieure (ou égale) au début est désormais une règle de validation locale. Le champ porte un `validator` qui lit `startKey`/`endKey` dans les données du formulaire : la soumission est bloquée et « The end date must be after the start date » s'affiche sous le champ, avec `propertyPath` égal à `endKey`. Avant, le message n'était qu'affiché et la plage invalide partait à l'API. Pour cela, `validator` reçoit les données du formulaire en second argument (`validator(value, data)`), et une `Error` levée par un validator peut nommer sa propriété via `propertyPath`.
- 6b10fe7: `createForm` : un `defaultValue` qui vaut `0`, `false` ou `""` est désormais appliqué. Il était ignoré parce que le test portait sur sa véracité : un switch par défaut à `false` ou un compteur à `0` partaient à `undefined` et manquaient dans les données envoyées. Seul un `defaultValue` absent (`undefined`) est ignoré.
- de2a77d: `FormArrayInputController` : une valeur vide n'affiche plus de bloc implicite (le `{}` fantôme ne se retrouve plus dans la valeur envoyée après « Ajouter »). `max` limite désormais l'ajout de blocs (message traduisible « This collection should contain {{max}} elements or less. ») et `min` devient une règle de validation vérifiée à la soumission (« This collection should contain {{min}} elements or more. ») au lieu de bloquer l'ajout. La liste suit `formInput.value` quand elle change de l'extérieur (`updateData`, chargement asynchrone).
- 2d27408: `FormArrayInputController` : la corbeille retire de nouveau un bloc JSON-LD qui ne porte que `@id` (chargé depuis API Platform) — la recherche se faisait dans la colonne `id` avec la valeur de `@id` et ne trouvait rien. Un bloc sans `id` ni `@id` (le bloc vide initial, par exemple) est désormais retiré lui aussi.
- 037da55: `createForm` ne partage plus de tableau ni d'objet avec `getFormConfig().defaultForm` : chaque formulaire a ses propres `errors`, `label`, `inputs`… (les composants et fonctions restent les mêmes). Une erreur poussée dans un formulaire n'apparaît plus dans les autres. `setFormConfig` remplace désormais les tableaux (`groups`, `errors`…) au lieu de les concaténer : l'appeler deux fois ne duplique plus rien.
- cb4ccd2: `form.onSubmit` asynchrone est désormais attendu : le chargement (et le bouton désactivé) couvre tout l'envoi, et le `onSubmit` passé à `useForm` reçoit les données résolues au lieu d'une Promise. Le type devient `(data) => Data | Promise<Data | void> | void` ; une valeur de retour vide conserve les données saisies.
- 5a8c37a: Le bouton d'envoi par défaut et la soumission par Entrée ne laissent plus de `unhandledrejection` quand `onSubmit` rejette sans `onError` : le formulaire réapparaît avec les valeurs saisies, et le rejet reste disponible pour qui appelle `formContext.onSubmit()`.
- 30d15a1: `createGroupForm` / `FormInputsGroup` : un champ sans `groups`, ou dont les groupes ne figurent pas dans `itemGroups`, n'est plus rendu nulle part. Il apparaît désormais dans une section sans titre, après les groupes par défaut ; la nouvelle option `groupOption.ungroupedPosition` (`"start"` | `"end"`) permet de la placer avant.
- 327a1c6: `translationKeys` et `fr` (`react-data-form/i18n`) couvrent désormais les textes de `ComboboxMulti` : `{{count}} selected` et `Unable to load the options.`.
- e14fe4e: Les boutons icône ont désormais un nom accessible, traduisible : effacer la date de `DatePickerInputController` (et donc `MomentInputController`) (`Clear the date`), vider `SelectSearchInputController` / `MultiSelectSearchInputController` (`Clear the selection`), retirer un badge de `MultiSelectSearchInputController` (`Remove {{label}}`), retirer l'image d'`IaImageInputController` (`Remove the image`), et les boutons lien, annuler et rétablir de la barre d'outils de `WysiwygInputController` (`Insert link`, `Undo`, `Redo`). Les clés rejoignent `translationKeys` et le dictionnaire `fr`.
- d796cf2: `Image` (aperçu de `MediaObjectInputController`, `IaImageInputController`) affiche désormais la source telle quelle — chaîne, ou `@id` d'un objet JSON-LD. Les IRI d'API ne sont plus réécrites vers `/api/public/media_object/image-id/{id}`, une route propre à une application : l'URL renvoyée par `port.toUrl` est respectée. Qui dépendait de cette réécriture doit la faire dans son `toUrl`. Sans source, plus aucune requête vers `placehold.co` : le repli local (icône, `role="img"`, libellé traduisible `Image unavailable` à défaut d'`alt`) s'affiche. Un `onError` passé par l'appelant est appelé sans plus désactiver ce repli.
- 3c6201a: Médias : la zone de dépôt vide de `MediaObjectInputController` (et de ses variantes PDF / documents) est un vrai `<button type="button">`, focusable, qui ouvre le sélecteur à Entrée ou Espace ; la tuile « Click to upload » de la galerie aussi. L'input fichier ne porte plus `id="image-upload"` en dur : son id vient de `formInput.id`, sinon de `useId()`, si bien que le libellé du champ lui est relié et que les ids restent uniques sur la page. Sans libellé, l'input est nommé par `dropzoneTitle`, et l'indication des formats lui est reliée par `aria-describedby`. Pendant l'envoi, une zone `role="status"` annonce le nouveau libellé `uploading` (« Uploading... »).
- e49f7c1: `MediaObjectGalleryInputController` : un média supprimé disparaît aussitôt de la liste, au lieu de revenir sous forme de case de dépôt vide parce que la galerie était relue avant la fin de `port.remove`. Si `port.gallery.read` rejette au chargement, `port.onError` reçoit `galleryLoadFailed`, le message s'affiche, et « Retry » relit la galerie (il ne la recrée plus) ; ce bouton est un `type="button"` qui ne soumet plus le formulaire. `allowedExtension` est désormais appliqué aux médias de la galerie (attribut `accept` et contrôle du format), et la tuile de création n'annonce plus un glisser-déposer qu'elle ne gère pas (le libellé `galleryCreateHint` n'est plus affiché, il est déprécié). `MediaObjectInputController` : si `port.describe` rejette, `port.onError` reçoit le nouveau libellé `describeFailed` au lieu d'un rejet non géré.
- d72fb62: `MediaObjectGalleryInputController` (et `MediaObjectDocumentGalleryInputController`) respecte désormais `readonly`, y compris via `action: "read"` : seules les vignettes sont affichées. L'emplacement d'ajout, les boutons de modification et de suppression et la tuile de création de galerie disparaissent, et le contrôleur n'appelle plus `upload`, `remove` ni `gallery.create` depuis une page en consultation. `readonly` est transmis à chaque élément de la galerie.
- be6ab1a: `MediaObjectInputController` : une valeur objet JSON-LD (`{ "@id": "/api/media_objects/1", contentUrl: … }`, le média embarqué que renvoie souvent API Platform) affiche de nouveau son aperçu. L'objet est ramené à son IRI (`getLdIri`) avant `port.toUrl`, qui recevait jusque-là l'objet brut et rendait un placeholder. Le type de `value` dans `MediaObjectInputControllerInputInterface` est désormais `string | BaseJsonLdItemInterface | null` au lieu de `any`.
- 0cbeeb0: `MediaObjectInputController` : une valeur `null` signifie désormais « pas d'image » au lieu de planter le rendu (`TypeError: Cannot convert undefined or null to object`). Le bouton « Delete the picture », qui repasse `null`, vide de nouveau le champ sans erreur, et un formulaire chargé avec `image: null` (cas courant avec API Platform) se monte normalement.
- 75f3230: `MediaObjectInputController` : l'aperçu suit désormais `formInput.value` au lieu d'être figé au montage. Une valeur arrivée après coup (`asyncData`, `updateData`, réinitialisation) affiche son image, une valeur remplacée affiche la nouvelle, et une valeur repassée à `undefined`/`null` retire l'ancienne. Seul l'aperçu d'un fichier en cours d'envoi reste un état local, oublié dès que la valeur change. Même correction pour `MediaObjectGalleryInputController`, dont la galerie suit l'IRI de `formInput.value`.
- 2b69126: `MediaObjectInputController` : une lecture de fichier ratée n'envoie plus rien. L'envoi part de `onload` et non plus de `onloadend`, qui se déclenchait aussi après une erreur et appelait `port.upload({ base64: null })` juste après le message `readFailed`. Un seul envoi à la fois : pendant la lecture et l'envoi, l'input est désactivé, la zone (marquée `aria-busy`) n'ouvre plus le sélecteur et ignore les fichiers déposés, ce qui évite qu'une réponse arrivée dans le désordre écrase la valeur et laisse un média orphelin.
- bdc2060: Champ nombre (`type: "number"`, `NumberInputController`) : un champ vidé enregistre désormais `null` au lieu de `0`, et une saisie partielle (`-`) ne stocke jamais `NaN`. `min`/`max` ne corrigent plus silencieusement la valeur pendant la frappe (l'écran et la valeur stockée divergeaient) : la valeur reste celle affichée et `validateForm` ajoute une violation traduisible — `This value should be greater than or equal to {{min}}` ou `This value should be less than or equal to {{max}}` — qui bloque la soumission.
- 868e3b9: `PriceInputController` respecte les ports `currency` et `intlLocale` en édition : le symbole, sa position (avant ou après le montant), le séparateur décimal et le placeholder sont dérivés de `Intl.NumberFormat(intlLocale, { style: "currency", currency })`, au lieu de « € », de la virgule et de « 0,00 » codés en dur. La saisie accepte toujours `.` ou `,` ; une devise sans décimales (JPY) n'accepte que des entiers. En lecture seule, une valeur vide s'affiche « - » au lieu de « 0,00 € ».
- d6f107f: `BooleanInputController`, `SwitchInputController`, `CheckboxInputController`, `MultiSelectSearchInputController`, `DateRangeInputController`, `FileInputController` et `IconInputController` respectent désormais `readonly`, y compris via `action: "read"` : la case et l'interrupteur sont contrôlés par la valeur du formulaire et passent en lecture seule, `MultiSelectSearchInputController` transmet `readonly` à `ComboboxMulti`, le champ fichier est désactivé, la plage de dates et l'icône s'affichent en texte. L'écran ne montre plus de changement que le formulaire refuse d'enregistrer.
- eca2f3f: Les loaders respectent `prefers-reduced-motion: reduce` : `Loader`, `LittleLoader`, `DotLoader`, `PageLoader` et les spinners `Loader2` des contrôleurs média et icône portent `motion-reduce:animate-none`, et `animate-spin-slow` s'arrête aussi dans `styles.css`. `FormStepDecorator` ne fait plus glisser ni fondre l'étape quand la préférence est activée (`useReducedMotion` de framer-motion). Les contournements côté application qui ciblaient les classes internes du loader (par exemple `.size-20:has(.loader-logo) > .animate-spin` dans leadz-ninja) peuvent être retirés.
- 153f9c0: `SelectRadioInputController`, `SelectCardInputController`, `SelectButtonInputController` : les options ne sont plus démontées à chaque sélection — leurs composants sont définis au niveau du module et `SelectInputController` ne met plus la valeur dans la `key` des options. Le focus clavier reste sur l'option choisie après un clic ou Espace. Ces contrôleurs, comme `SelectTimeInputController`, ne modifient plus le `formInput` reçu. Le radio est un vrai groupe accessible : `role="radiogroup"`, navigation aux flèches, un seul radio atteignable avec Tab, ids uniques (`useId`) et libellé relié à chaque bouton ; il n'étale plus `formInput`/`onChange` sur le `<button>`. `SelectItemPropsInterface` reçoit désormais `formInput` (optionnel).
- 06b618f: Formulaire par étapes : le compteur affiche la position de l'étape dans la liste triée (« Step 1 of 2 ») et non plus son `order` (on lisait « Step 10 of 2 » avec des `order` espacés). Le bouton suivant n'affiche plus « Continuer » en dur : il passe par `<Trans>` avec la clé anglaise **`Next`** — les applications qui traduisaient la clé `Continue` (jamais lue) doivent traduire `Next` à la place. Le badge `Invalid Form` (aucune étape) passe aussi par la traduction.
- 2d95fc9: `updateData(data)` (mode partiel, par défaut) fusionne de nouveau `data` avec les valeurs courantes : les champs absents de `data` gardent leur valeur au lieu de passer à `undefined`. `updateData(data, false)` remplace toujours toutes les valeurs. Le type accepte désormais `Partial<Data>`. Le patch de `dist/` appliqué par leadz-ninja (`patches/react-data-form@0.2.1.patch`) peut être retiré.
- 19f0c27: `useForm` ne modifie plus son état en place : `onChange`, `validate`, le chargement de `asyncData` et `form.loading` produisent un nouvel objet, sans toucher au formulaire déjà rendu (`updateFormByFormInput` et `validateForm` ne modifient plus le formulaire ni les champs reçus). Plusieurs `onChange` dans le même tick (comme `DateRangeInputController`) se cumulent sans s'appuyer sur une mutation. `updateData` et `updateForm` ne remontent plus tous les champs : la clé de rendu ne dépend plus de `form.version`, seul un champ dont la valeur a changé est remonté — le champ qui a le focus le garde, et l'état local des autres champs est conservé. Aucun avertissement `react-hooks/exhaustive-deps` ne reste.
- 7eb2958: `addErrorFromViolations` ne perd plus de violation : un `propertyPath` vide, ou qui ne correspond à aucun champ, va dans `form.errors` (affiché par `FormErrors`), et un chemin imbriqué (`address.street`, `items[0].name`, `items.0.name`) est posé sur le champ parent. `form.errors` est réinitialisé à chaque appel au lieu de s'accumuler. Le message de repli est désormais `"Invalid value"`, passé par `translate`.
- 3c479c8: `WysiwygInputController` : l'extension Link n'est plus déclarée deux fois (StarterKit l'embarque depuis TipTap 3), ce qui supprime l'avertissement `[tiptap warn]: Duplicate extension names found: ['link']`. Le lien se configure via `StarterKit.configure({ link })`, sans changement de rendu. Le placeholder vient de `formInput.placeholder`, sinon de la clé traduisible `Start writing something great…`. L'éditeur suit désormais une valeur changée de l'extérieur (`setContent` sans émettre `onChange`), au lieu de ne lire `value` qu'au montage.
- e9cf7e8: Correction de sécurité (XSS) : en lecture (`readonly: true` ou `action: "read"`), `WysiwygInputController` affichait la valeur HTML sans l'assainir, si bien qu'un contenu stocké côté API (`<img src="x" onerror="…">`, `<script>`…) exécutait du JavaScript chez celui qui le consultait. `WysiwygReader` passe désormais la valeur par `sanitizeHtml`, comme l'éditeur pour sa valeur initiale (et plus seulement au collage). `sanitizeHtml` est durci : `href` et `src` n'acceptent plus que `http:`, `https:`, `mailto:`, `tel:` et les URL relatives (`javascript:`, `data:`, `vbscript:`… sont retirés), et les liens `target="_blank"` reçoivent `rel="noopener noreferrer"`. Sans DOM (rendu serveur), le HTML est échappé au lieu d'être rendu tel quel.

## 0.3.2

### Patch Changes

- f7bcdbc: fix: the summary under `DateRangeInputController` ("Selected range: …") no longer hard-codes the English "at" between date and time. It uses the long localised formats of the `dateLocale` port (`PPP`, `PPPp`), so a French app reads "2 novembre 2026 à 07:46" instead of "2 novembre 2026 at 07:46". Without a locale, date-fns keeps US English ("November 2nd, 2026 at 7:46 AM").

  The colon after "Selected range" goes through the `"{{label}}:"` translation key, so a French app can set it off with a non-breaking space ("Période sélectionnée : …").

## 0.3.1

### Patch Changes

- d4157b6: fix: the `react-mini-i18n` peer accepts 0.2 (`^0.1.0 || ^0.2.0`), so `pnpm add react-data-form react-mini-i18n resource-registry` installs react-mini-i18n 0.2.0 instead of stopping on `ERESOLVE`

  - In 0.x a caret pins the minor: `^0.1.0` ruled out react-mini-i18n 0.2.0, which only adds `initialTranslations` and a server render. 0.1 stays accepted, so an app still on it is not forced to move.

## 0.3.0

### Minor Changes

- 4600f01: The default theme (`react-data-form/styles.css`) now follows the Hermez design system instead of shadcn's neutral greys. Visible only if you import that stylesheet; an app that declares its own theme variables is unaffected.

  - Colours: warm "stone" greys (background `#fafaf9`, text `#1c1917`, secondary text `#57534e`, border `#e7e5e4`, fields `#d6d3d1`), orange primary `#bf4a02` with white text, focus ring `#e46212`, highlight `#fff6ee`. The `.dark` variant keeps the same hue (background `#0c0a09`, primary `#ff8b44`).
  - Radius: `--radius` goes from `0.875rem` to `0.75rem`, and `--radius-2xl` to `--radius-4xl` are now derived from it, so square-cornered themes no longer get pill-shaped buttons.
  - Fonts: `--font-sans` becomes the system font stack, and new `--typeface-heading` / `font-heading` point to "Bricolage Grotesque Variable" with a system fallback. The library ships no font and no rule on your `h1`–`h6`.
  - New tokens: `--success`, `--info`, `--glory`, `--warning`, `--chart-1` to `--chart-5`, and warm-tinted `shadow-sm` / `shadow-md` / `shadow-lg` (plus `shadow-glow`).

## 0.2.1

### Patch Changes

- 125d485: `PasswordInputController` reprend le rendu des autres champs texte : même
  `Input` que `DefaultInputController` (hauteur, rayon, fond, bordure, focus),
  sans cadenas ni placeholder `"..."` par défaut. Le bouton œil est centré sur
  l'input (`z-10`) et ses libellés passent par `translate`. L'id par défaut
  devient `formInput.id ?? formInput.name`, pour que mot de passe et
  confirmation n'aient plus le même id.
- 68225c6: `PasswordInputController` respecte `readonly` (et `required`) comme
  `DefaultInputController`, et son bouton œil a un focus visible. `Input` neutralise
  le fond et la couleur de texte imposés par Chrome sur un champ pré-rempli
  (`:autofill`) : les champs texte (Email, Password…) gardent les couleurs du
  thème, en clair et en sombre.
- fa9f665: Documente que `useForm` ne lit `form` qu'au premier rendu, comme
  `defaultValue` : repasser un autre objet ensuite n'a aucun effet. Pour changer
  de déclaration, appeler `updateForm` (les valeurs saisies sont conservées) ou
  remonter le composant avec une nouvelle `key`. JSDoc de `useForm` et README à
  jour.

## 0.2.0

### Minor Changes

- 1377903: Les blocs d'un `FormArrayInputController` se replient.

  - Chaque en-tête de bloc porte un chevron qui masque son sous-formulaire :
    la poignée de drag, l'ordre et le libellé restent, donc une page longue se
    réordonne sans dérouler son contenu. Le bouton porte `aria-expanded` et un
    `aria-label` traduit par les clés `collapse` / `expand`.
  - Replier est un état d'affichage : il ne passe jamais par `onChange` et ne
    rentre pas dans la valeur du formulaire.
  - Nouvelle option `closedByDefault` sur
    `createFormArrayInputController({ closedByDefault: true })` : la liste monte
    entièrement repliée, les blocs ajoutés ensuite aussi — sauf celui qu'on vient
    d'insérer, qui s'ouvre.

- 7a59564: `react-data-form/media` now ships the media controllers, behind a port.

  - `MediaObjectInputController` (upload, drag & drop, image editing, document
    preview) and `MediaObjectGalleryInputController`, along with their factories
    `mediaObjectInputControllerFactory`,
    `mediaObjectGalleryInputControllerFactory`, the `createMediaObjectInput` /
    `createMediaObjectWithPdfInput` / `createMediaObjectDocumentInput` inputs and
    the `IMAGE_ACCEPTED_TYPES`, `PDF_ACCEPTED_TYPE`, `DOCUMENT_ACCEPTED_TYPES`
    accepted types.
  - The API behind the upload stays in the application: it implements
    `MediaObjectPortInterface` and injects it through `<MediaObjectProvider>`,
    which the controllers read with `useMediaObjectPort()`. Errors are reported
    through the port's `onError`, so the library carries no notification system
    of its own.
  - Displayed strings default to English and are overridden label by label
    through the provider's `labels`.
  - `createInMemoryMediaObjectPort()` implements the port in memory, for tests,
    stories and documentation pages.
