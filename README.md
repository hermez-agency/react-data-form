![react-data-form](https://raw.githubusercontent.com/hermez-agency/brand-assets/main/projects/react-data-form/banner.png)

# react-data-form

[![CI](https://github.com/hermez-agency/react-data-form/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hermez-agency/react-data-form/actions/workflows/ci.yml)

[Documentation & live demos](https://hermez.dev/react-data-form/)

Data-driven React forms: you describe a form as an object, the library renders
the fields, holds the state, validates, and reports the errors your API sends
back.

Built for JSON-LD / [API Platform](https://api-platform.com) backends, but
usable with any of them.

```tsx
import { DatePickerInputController, FormElement, useForm } from "react-data-form"

const formContext = useForm({
  form: {
    label: { title: "My profile" },
    inputs: {
      firstName: { label: "First name" },
      email: { type: "email", label: "Email" },
      birthDate: { label: "Born on", controller: DatePickerInputController },
    },
    onSubmit: (data) => api.patch("/me", data),
  },
})

return <FormElement {...formContext} />
```

## Contents

- [Installation](#installation)
- [Configuration](#configuration)
- [Entry points](#entry-points)
- [Concepts](#concepts)
- [Available field controllers](#available-field-controllers)
- [Development](#development)
- [Author](#author)

## Installation

```bash
pnpm add react-data-form react-mini-i18n resource-registry
```

`react` and `react-dom` (19),
[`react-mini-i18n`](https://github.com/hermez-agency/react-mini-i18n) and
[`resource-registry`](https://github.com/hermez-agency/resource-registry) are
peer dependencies — your copies are the ones used.

Those two are peer dependencies rather than plain dependencies because each owns
a module-level singleton: a translation dictionary on one side, a resource
registry on the other. Two copies in `node_modules` would mean two dictionaries
and two registries, so half your translations would appear ignored and forms
registered on one side would be invisible from the other.

### Styles

The components are written with [Tailwind CSS v4](https://tailwindcss.com)
classes backed by the shadcn theme variables. Tailwind must scan the library's
compiled files to generate those classes:

```css
@import "tailwindcss";
@source "../node_modules/react-data-form/dist";
```

If your application has no shadcn theme yet, import the neutral one shipped
here — otherwise **do not** import it, and the library will pick up your own
palette:

```css
@import "react-data-form/styles.css";
```

The components also write `data-horizontal:` and `data-vertical:` classes (the
separator's and the slider's sizes). That stylesheet declares both variants, and
so does shadcn's `shadcn/tailwind.css`; if your theme has neither, add them, or
the separators stay invisible:

```css
@custom-variant data-horizontal {
  &:where([data-orientation="horizontal"]) {
    @slot;
  }
}
@custom-variant data-vertical {
  &:where([data-orientation="vertical"]) {
    @slot;
  }
}
```

## Configuration

The library assumes no backend, no router and no visual identity. Those touch
points go through ports injected once at startup. All of them have defaults, so
the library works with no configuration at all.

```tsx
import { configurePorts } from "react-data-form"
import { fr } from "date-fns/locale"

configurePorts({
  // Locale used by the date fields. Defaults to US English.
  dateLocale: fr,
  // BCP 47 tag used by Intl for dates and amounts, and the currency for prices.
  intlLocale: "fr-FR",
  currency: "EUR",
  // Cleans the HTML of the rich-text editor (initial, pasted, emitted and read
  // values). A built-in sanitizer is used by default; pass your own function
  // (e.g. DOMPurify.sanitize) to replace it, or false to disable it.
  sanitizeHtml: (html) => DOMPurify.sanitize(html),

  components: {
    // Renders the readable label of an IRI in dropdowns.
    // By default the raw identifier is shown.
    iriLabel: ({ iri }) => <ResourceName iri={iri} />,
    // Brand mark shown at the centre of the loader. Defaults to nothing.
    logo: MyLogo,
  },
})
```

Form-wide behaviour is set separately, through `setFormConfig`:

```ts
import { setFormConfig } from "react-data-form"

setFormConfig({
  defaultForm: {
    label: { success: "Saved", error: "The form is invalid" },
  },
})
```

`label.error` is shown after a submission that fails validation, and the first
invalid field gets the focus; `label.success` is announced after a successful
one. Set `showSuccess: false` when your application confirms the save itself.

### Validate while typing

By default a form validates on submission. Set `validateOnChange` to `true`
(a 1 s pause) or a number of milliseconds to validate the edited field once the
typing pauses:

```ts
const form = {
  validateOnChange: true,
  inputs: {
    username: {
      // May return a promise: it is awaited, and an answer that arrives after a
      // more recent keystroke is ignored
      validator: async (value) => {
        if (await isTaken(value)) throw new Error("Already taken")
      },
    },
    password: {},
    confirm: {
      dependsOn: ["password"], // validated again when `password` is edited
      validator: (value, data) => {
        if (value !== data.password) throw new Error("Does not match")
      },
    },
    note: { validateOnChange: false }, // or a number: this field's own pause
  },
}
```

Only the edited field is validated, plus the fields that list it in `dependsOn`
and were edited or already show an error. A field that was never edited shows no
error, and an error clears as soon as the field is valid again, without waiting
for the pause. Submission still validates everything (it does not wait for
asynchronous validators), and the violations your API returns stay under their
field until that field is edited.

### Check a value with the API

`validateAsync(value, data)` asks the API about a value that only it can judge
(an email already taken) and resolves to the error message, or to `null`:

```ts
email: {
  validateAsync: async (value) =>
    (await isEmailTaken(value)) ? "Already taken" : null,
  validateAsyncDelay: 500, // pause in ms after the last keystroke (default 500)
}
```

It runs once the typing pauses, only when the other checks pass and the value is
not empty; an answer that arrives after a more recent edit is ignored. The field
shows "Checking…" (`formInput.validating`) meanwhile, and a submission waits for
the check in progress. A rejected call shows no error: the API still has the last
word on submission.

### Translation

Labels go through
[`react-mini-i18n`](https://github.com/hermez-agency/react-mini-i18n), so your
application and the forms share one dictionary:

```ts
import { setTranslation } from "react-mini-i18n"

setTranslation({ "My profile": "Mon profil" })
```

The library's own labels are plain English, so they read fine with no
dictionary. `react-data-form/i18n` lists them all in `translationKeys` and ships
a French dictionary, `fr`, covering exactly those keys:

```ts
import { setTranslation } from "react-mini-i18n"
import { fr } from "react-data-form/i18n"

setTranslation({ ...fr, "My profile": "Mon profil" })
```

## Entry points

| Import                  | Contents                                                         |
| ----------------------- | ---------------------------------------------------------------- |
| `react-data-form`       | Core: `useForm`, `FormElement`, field controllers, configuration |
| `react-data-form/group` | Splitting fields into collapsible sections                       |
| `react-data-form/hydra` | Forms generated from an API Platform Hydra documentation         |
| `react-data-form/i18n`  | `translationKeys` and the French dictionary `fr`                 |
| `react-data-form/media` | Media fields: upload, gallery, image editor                      |
| `react-data-form/step`  | Multi-step forms with navigation                                 |

## Concepts

### A form is data

A form is a `FormInterface` object describing its fields, labels, action and
behaviour. Nothing is hardcoded in JSX, so the same description can be stored,
transformed, or generated from an API schema.

```ts
const form: FormInterface = {
  action: ActionList.create,
  inputs: {
    name: { label: "Name", required: true },
    price: { label: "Price", controller: PriceInputController },
  },
}
```

### Generating a form from API Platform

`react-data-form/hydra` turns a class of the Hydra documentation served on
`/api/docs.jsonld` into a `FormInterface`. The function is pure: fetching the
document is up to the application.

```ts
import { createFormFromHydraClass } from "react-data-form/hydra"

const docs = await fetch("/api/docs.jsonld").then((response) => response.json())

const form = createFormFromHydraClass(docs, "#Review", {
  onSearch: (query, relation) => searchIris(relation.range, query),
  inputs: {
    body: { label: "Review" },
    letter: false, // left out
  },
})
```

| Hydra                             | Field                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `xsd:string` (or `xmls:string`)   | `DefaultInputController`                                                                                         |
| `xsd:integer`, `decimal`, `float` | `NumberInputController`                                                                                          |
| `xsd:dateTime`, `date`            | `DatePickerInputController`                                                                                      |
| `xsd:boolean`                     | `SwitchInputController`                                                                                          |
| range pointing to another class   | `SelectSearchInputController`, `MultiSelectSearchInputController` for a collection, searching through `onSearch` |
| `hydra:title`                     | `label`                                                                                                          |
| `hydra:required`                  | `required`                                                                                                       |
| not `hydra:writeable`             | `readonly`; left out when not `hydra:readable` either                                                            |

`options.inputs` is merged over each generated field; `false` removes one.

### The declaration is read once

`useForm` builds its state from `form` on the first render only, the way an
uncontrolled `<input>` reads `defaultValue`. Passing a different `form` object
later — another controller, `required` toggled, a field added or removed —
changes nothing on screen. To switch declaration:

- call `updateForm` from the returned context; the values already entered are
  kept for the fields that still exist:

  ```tsx
  const formContext = useForm({ form })
  useEffect(() => {
    formContext.updateForm(nextForm)
  }, [nextForm])
  ```

- or remount the component holding `useForm` with a new `key`, which starts
  from a blank state:

  ```tsx
  <ProfileForm key={formSignature} form={nextForm} />
  ```

### Submitting: `form.onSubmit` then `useForm({ onSubmit })`

Two callbacks take part in a submission, in this order, once the fields are
valid:

1. `form.onSubmit`, on the declaration, sends the data — usually to the API. It
   may be synchronous or return a promise: the form stays loading, and the
   submit button disabled, until it settles. What it returns (or resolves to)
   becomes the submitted data; returning nothing keeps the entered data.
2. `useForm({ onSubmit })`, on the hook, is told what was submitted: it
   receives the data from step 1, never a promise. Use it to react in the
   component — close a dialog, navigate, refresh a list.

```tsx
const formContext = useForm({
  form: {
    inputs: { email: { type: "email", label: "Email" } },
    onSubmit: (data) => api.patch("/me", data), // awaited
  },
  onSubmit: (savedUser) => navigate(`/users/${savedUser.id}`),
})
```

If either step rejects with a body carrying `violations` (API Platform's
`problem+json`), each violation is shown under its field — or above the submit
button when no field matches — the loader stops, and `useForm({ onError })`
receives the error as thrown, for a toast. Another format is read through
`setFormConfig({ extractViolations: (error) => error?.response?.data })`.

### Fields delegate rendering to a controller

Every field is rendered by a _controller_: a React component receiving
`{ formInput, onChange }` and needing to know nothing else about the form.

Without a `controller`, a field falls back to `DefaultInputController`, an HTML
`<input>` driven by the field's `type` (`text`, `email`, `number`,
`password`…). For anything else, name the controller explicitly:

```ts
inputs: {
  description: { controller: WysiwygInputController },
}
```

A field carrying a `form` key is rendered as a nested sub-form.

Writing your own controller means writing a component that satisfies
`InputControllerInterface` — no registration step involved:

```tsx
const UppercaseInputController = ({
  formInput,
  onChange,
}: InputControllerInterface) => (
  <input
    id={formInput.id}
    value={formInput.value ?? ""}
    onChange={(e) => onChange({ ...formInput, value: e.target.value.toUpperCase() })}
  />
)
```

### The form registry

`addForm` registers a form under an IRI and `getForm` finds it back by type,
both exported from the main entry point:

```ts
import { addForm, getForm } from "react-data-form"
import { createResource } from "resource-registry"
```

Both write into the **same** registry. If your application also declares
resources, import `createResource` from `resource-registry` rather than keeping
a copy of it: two registries in memory would keep `searchMetaData` from
connecting a resource to its form.

That registry is what makes [asymmetric arrays](#asymmetric-arrays) possible: a
field can render entries whose shapes it does not know at build time, as long as
each entry names the form it was created from.

### Asymmetric arrays

An array field whose entries do not share a shape — a title, a rich text, a
gallery — is what a page builder needs. Three steps.

**Register each shape.** `@for` is the tag: it is what an entry stores as its
`type`, and what the palette is asked for. `name` and `icon` are what the
palette displays.

```tsx
import { addForm, WysiwygInputController } from "react-data-form"
import { Heading, Text } from "lucide-react"

addForm("titleForm", {
  "@for": ["title"],
  name: "Title",
  icon: Heading,
  inputs: {
    order: {},
    data: { label: "Your title" },
  },
})

addForm("longTextForm", {
  "@for": ["long-text"],
  name: "Rich text",
  icon: Text,
  inputs: {
    order: {},
    data: { label: "Your text", controller: WysiwygInputController },
  },
})
```

**Offer them in a field.** `createFormArrayInputController` builds the field and
wires `FormArrayInputController` as its controller. `forms` names the tags the
insertion palette offers — those, and nothing else, even if the registry holds
more.

```ts
import { createFormArrayInputController } from "react-data-form"

const form: FormInterface = {
  inputs: {
    blocks: createFormArrayInputController({
      label: "Blocks",
      draggable: true,
      identifierKey: "order",
      forms: ["title", "long-text", "gallery"],
    }),
  },
}
```

**Let each entry find its shape back.** Picking _Gallery_ in the palette appends
`{ id, type: "gallery", order }` to the value. At render, every entry is looked
up with `getForm({ type })`, so nothing about the shapes is hardcoded in the
field: store the array as-is and it renders back the same.

Options accepted by `createFormArrayInputController`, on top of the usual field
keys:

| Option            | Effect                                                                                                                                                                                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `forms`           | The `@for` tags offered in the palette. An empty array is **not** the same as omitting the key: it offers _every_ registered form. Omitted entirely, there is no palette at all — just an "Add" button appending a blank entry built from `form`.                                                        |
| `draggable`       | Adds a grip handle to each block header: drag it with a mouse or a finger (Pointer Events) and drop the block onto another, or focus it and use the arrow keys. "Move up" / "Move down" buttons and the order input reorder with or without it; every move reindexes the whole array, without duplicate. |
| `closedByDefault` | Mounts every block folded. A block header always carries a chevron folding its body away — handle and order stay, so a long page stays reorderable — and folding is display state only, never part of the value. A block just added opens.                                                               |
| `identifierKey`   | The key holding the position, defaulting to `"order"`. It is edited from the block header, and hidden from the block body when the shape declares it as a field.                                                                                                                                         |
| `defaultValue`    | The entries the field starts with, as a value or a function returning one.                                                                                                                                                                                                                               |
| `form`            | The fallback shape, rendering entries that carry no `type`, or one no registered form answers to. With a palette wired up every entry has a type, so it rarely comes into play.                                                                                                                          |

A live, manipulable example sits on the
[Asymmetric forms](https://hermez.dev/react-data-form/?page=multi-forms)
page of the documentation site.

## Available field controllers

All exported from `react-data-form`, to be passed as a field's `controller`.

**Text** — `DefaultInputController`, `TextAreaInputController`,
`PasswordInputController`, `EmailInputController`, `WebsiteInputController`,
`PhoneInputController`, `WysiwygInputController`, `SearchInputController`,
`AutocompleteInputController`.

**Numbers** — `NumberInputController`, `PriceInputController`,
`DurationInputController`, `SliderInputController` (`min`, `max`, `step`;
`range: true` for a `[start, end]` pair).

**Dates** — `DateInputController`, `DatePickerInputController`,
`DateRangeInputController`, `TimeInputController`, `SelectTimeInputController`,
`MomentInputController`.

**Choices** — `SelectInputController`, `SelectSearchInputController`,
`MultiSelectInputController`, `MultiSelectSearchInputController`,
`SelectRadioInputController`, `SelectCardInputController`,
`SelectButtonInputController`, `CheckboxInputController`,
`SwitchInputController`, `BooleanInputController`, `IconInputController`,
`ColorInputController` (hexadecimal code; `valueOptions` as a palette).

**Composite** — `ArrayInputController`, `FormArrayInputController`
(page builder), `FormInputController` (sub-form), `BlockOrderInput`,
`FileInputController`, `IaImageInputController`.

**Media** — `react-data-form/media` ships `MediaObjectInputController`
(upload, drag & drop, document preview), `MediaObjectGalleryInputController`
and `ImageEditor`, a crop-and-rotate editor.

### Media go through a port

The media controllers know how to render an upload; they know nothing about the
API behind it. Everything they need is described by `MediaObjectPortInterface`,
which the application implements and injects — so no route, no payload and no
authentication ever reaches the library.

```tsx
import {
  MediaObjectProvider,
  MediaObjectPortInterface,
} from "react-data-form/media"

const mediaObjectPort: MediaObjectPortInterface = {
  upload: async ({ base64, role, gallery }) => {
    const media = await api.post("/api/media_objects", {
      fileInBase64: base64,
      role,
      gallery,
    })
    return media["@id"]
  },
  replace: async ({ iri, base64 }) => { /* … */ },
  remove: async (iri) => { /* … */ },
  describe: async (iri) => ({ mimeType: "image/png", label: "photo.png" }),
  toUrl: (iri, options) => (iri ? `/files/${iri}${options?.download ? "?download=1" : ""}` : undefined),
  gallery: {
    create: async ({ role }) => ({ iri: "…", items: [] }),
    read: async (iri) => ({ iri, items: [] }),
  },
  // The library ships no toast of its own: plug yours here.
  onError: (message) => toast.error(message),
}

<MediaObjectProvider port={mediaObjectPort} labels={{ edit: "Modifier" }}>
  <App />
</MediaObjectProvider>
```

`useMediaObjectPort()` gives access to the port and throws an explicit error
outside of the provider. Labels default to English and are overridden one by one
on the provider. For a test, a story or a demo,
`createInMemoryMediaObjectPort()` implements the whole port in memory, with no
server behind it.

### When a media is deleted on the server

`deleteOn` decides what happens to a media that leaves the field — the cross, a
new file chosen over it, or the image editor:

| `deleteOn`          | Cross                                     | New file                          | Image editor                          |
| ------------------- | ----------------------------------------- | --------------------------------- | ------------------------------------- |
| `"never"` (default) | detaches the media                        | uploads a new media               | uploads the edited image as a new one |
| `"immediate"`       | asks for confirmation, then `port.remove` | uploads, then removes the old one | `port.replace`, the IRI does not move |

With `"never"`, nothing stored is touched before the form is saved: leaving or
cancelling the form leaves the entity pointing at an intact media. The media
nobody points at any more are for the API to clean up. `"immediate"` suits a
field whose media are not tied to a form submit.

```tsx
avatar: createMediaObjectInput({ deleteOn: "immediate" })
```

The items of `MediaObjectGalleryInputController` always use `"immediate"`: a
media belongs to its gallery on the server, so letting go of it only in the
form would leave it there. The confirmation texts are the `deleteConfirmTitle`,
`deleteConfirmDescription`, `deleteConfirm` and `deleteCancel` labels.

## Development

```bash
pnpm install
pnpm test          # Vitest + Testing Library
pnpm test --coverage # same, with the coverage and its floor
pnpm typecheck
pnpm lint
pnpm build         # tsdown → dist/ (ESM + types)
```

### Releasing

Versioning goes through [changesets](https://github.com/changesets/changesets):

```bash
pnpm changeset       # describe the change and its impact (patch / minor / major)
git commit && git push
```

CI publishes to npm once merged to `main`.

## Author

A Hermez product — [hermez.dev](https://hermez.dev).

## License

MIT
