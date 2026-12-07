import { use, useEffect, useMemo, useRef, useState } from "react"
import { FormBuiltInterface, FormInterface } from "@/form/FormInterface"
import { FormInputInterface } from "@/form/FormInputInterface"
import { createForm } from "@/form/utils/createForm"
import { validateForm } from "@/form/utils/validateForm"
import { formHasError } from "@/form/utils/formHasError"
import { updateFormByFormInput } from "@/form/utils/updateFormByFormInput"
import { updateForm } from "@/form/utils/updateForm"
import { upsertForm } from "@/form/utils/upsertForm"
import { getDataFromForm } from "@/form/utils/getDataFromForm"
import { addErrorFromViolations } from "@/form/utils/addErrorFromViolations"
import { isEmptyValue, validateFormInput } from "@/form/utils/validateFormInput"
import getFormInputInForm from "@/form/utils/getFormInputInForm"
import getFormInputsFromForm from "@/form/utils/getFormInputsFromForm"
import { isFormInputHidden } from "@/form/utils/isFormInputHidden"
import ViolationInterface, { createViolation } from "@/form/Violation"
import { getFormConfig } from "@/form/FormConfig"
import { isDeepEqual } from "@/internal/utils/object/isDeepEqual"
import useDebounceCallback from "@/internal/hook/useDebounceCallback"
import { BooleanStateInterface, useBoolean } from "@/internal/hook/useBoolean"
import { useEffectCallback } from "@/internal/hook/useEffectCallback"
import { FormContext } from "@/form/provider/FormContext"
import { clearDraft, getDraftData, readDraft, writeDraft } from "@/form/utils/draft"
import { createPubSub, Index } from "coooking-pubsub"
import { translate } from "react-mini-i18n"

// Pause in the typing before a `validateOnChange: true` field is validated
const VALIDATE_ON_CHANGE_DELAY = 1000
// Pause in the typing before a `validateAsync` is called
const VALIDATE_ASYNC_DELAY = 500

/** The pause in ms a `validateOnChange` setting stands for, if it is on. */
function toDelay(setting: boolean | number | undefined, fallback?: number) {
  if (setting === true) return fallback ?? VALIDATE_ON_CHANGE_DELAY
  return typeof setting === "number" && setting >= 0 ? setting : undefined
}

const DRAFT_DELAY = 1000

/** A draft saved by an earlier visit, waiting for the user's choice. */
export interface FormDraftInterface<Data extends object = any> {
  /** The values that were saved, sensitive inputs excluded. */
  data: Partial<Data>
  /** Puts the values in the form. The draft stays stored until a submission. */
  restore: () => void
  /** Deletes the draft. */
  discard: () => void
}

export interface UseFormParams<Data extends object = any> {
  /**
   * Declaration of the form, read once on mount — like `defaultValue` on an
   * uncontrolled input. Passing a different object on a later render has no
   * effect: to switch declaration, call `updateForm` from the returned context
   * (entered values are kept), or remount the component with a new `key`.
   */
  form: FormInterface<Data> | FormBuiltInterface<Data>
  onChange?: (data: Data, form: FormBuiltInterface<Data>) => void
  onSubmit?: (data: Data) => void | Promise<void>
  /**
   * Called when the submission rejects — `form.onSubmit` or `onSubmit` — with
   * the error as thrown and the form as displayed. Violations found by
   * `extractViolations` (see `setFormConfig`) are already under their fields.
   */
  onError?: (error: unknown, form: FormBuiltInterface<Data>) => void
  // TODO : merge async Data and data
  asyncData?: () => Promise<Data>
  /**
   * Called when `asyncData` (or `form.getData`) rejects. The form stops
   * loading and shows a form error either way.
   */
  onLoadError?: (error: unknown) => void
  data?: Data
  /**
   * Asks the browser to confirm before leaving the page (`beforeunload`)
   * while the form has unsaved changes, see {@link FormContextOutput.isDirty}.
   */
  warnOnLeave?: boolean
}

/**
 * Outcome of the last submission: its validation failed ("error") or the data
 * was sent ("success").
 */
export interface FormSubmitResultInterface {
  status: "success" | "error"
}

export interface FormContextOutput<Data extends object = any> {
  parentFormContext?: FormContextOutput<Data>
  updateData: (data: Partial<Data>, partial?: boolean) => void
  form: FormBuiltInterface<Data>
  onChange: (input: FormInputInterface) => void
  onSubmit: () => Promise<Data | undefined>
  ready: boolean
  /**
   * The reason `asyncData` (or `form.getData`) rejected, if it did.
   */
  loadError?: unknown
  /**
   * Outcome of the last submission, a new object on each one. Cleared when a
   * new submission starts; a success is also cleared when a value changes.
   */
  submitResult?: FormSubmitResultInterface
  updateForm: (form: FormBuiltInterface) => FormBuiltInterface
  onSuccess: Index<Data>
  isLoading: BooleanStateInterface
  /**
   * Validates the current values, shows the violations — sub-forms included —
   * and tells whether the form is valid.
   */
  validate: () => boolean
  /**
   * Registers the validation of a sub-form, run with the form's own on every
   * submission. Returns the function that unregisters it.
   */
  registerSubForm: (validate: () => boolean) => () => void
  /**
   * Whether the values differ — deep comparison — from the ones the form was
   * built or loaded with, or last submitted successfully.
   */
  isDirty: boolean
  /**
   * Puts those values back and clears the violations: `isDirty` is false again.
   * `originalData` is left as it is.
   */
  reset: () => void
  /**
   * The draft saved by an earlier visit (`form.draftKey`), until it is
   * restored or discarded. While it is offered, new edits are not saved.
   */
  draft?: FormDraftInterface<Data>
}

/**
 * Holds the state of a form: values, validation, submission.
 *
 * `form` is only read on the first render; see {@link UseFormParams.form}.
 */
export default function useForm<Data extends object = object>({
  form,
  data,
  onChange,
  onSubmit,
  onError,
  asyncData,
  onLoadError,
  warnOnLeave = false,
}: UseFormParams<Data>): FormContextOutput<Data> {
  // Extraire les constantes
  const DEBOUNCE_DELAY = 1500
  const isLoading = useBoolean(false)
  const [onSuccess] = useState(createPubSub())
  const isFetching = useRef(false)
  // A root form has no parent: the context is then empty.
  const parentContext = use(FormContext)
  const parentFormContext = parentContext.form
    ? (parentContext as FormContextOutput<Data>)
    : undefined
  const subForms = useRef(new Set<() => boolean>())
  // The form errors set by the last failed submission, cleared by the next one
  const submitErrors = useRef<string[]>(undefined)
  const [isReady, setIsReady] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<unknown>()
  const [submitResult, setSubmitResult] = useState<FormSubmitResultInterface>()
  const [currentForm, setCurrentForm] = useState<FormBuiltInterface<Data>>(
    form.isBuilt
      ? (form as FormBuiltInterface<Data>)
      : createForm(form, data ?? ({} as Data))
  )
  // The latest state, ahead of the render: several changes in the same tick
  // (a date range sends both of its bounds) each build on the previous one,
  // without mutating the state already rendered.
  const latestForm = useRef(currentForm)
  // The values of originalData as the form shows them, defaults included:
  // what isDirty compares against and reset() goes back to.
  const [pristineData, setPristineData] = useState<Data>(currentForm.data)
  const pristineRef = useRef(pristineData)
  pristineRef.current = pristineData

  // Validation while typing. The sequence number of a field changes with each
  // edit: an answer of an asynchronous validator is only kept while its number
  // is still the current one.
  const sequences = useRef(new Map<string, number>())
  // Fields whose validator answered with a promise: not run on each keystroke
  const asyncInputs = useRef(new Set<string>())
  // Fields whose violations come from the server: cleared by the next edit
  const serverViolations = useRef(new Set<string>())
  // Fields the user edited: the only ones a dependency validates for them
  const editedInputs = useRef(new Set<string>())
  const waitingInputs = useRef(new Set<string>())
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  // `validateAsync` checks: one debounce and one sequence number per field, and
  // the check in flight, which a submission waits for
  const asyncTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const asyncSequences = useRef(new Map<string, number>())
  const asyncRuns = useRef(new Map<string, Promise<void>>())
  // The answer of `validateAsync` kept for a value: put back after `validate()`
  const asyncAnswers = useRef(new Map<string, { value: unknown; message: string }>())

  const draftKey = currentForm.draftKey
  const [savedDraft, setSavedDraft] = useState<Partial<Data>>()
  const draftTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const draftOffered = useRef(false)

  const cancelDraftSave = () => clearTimeout(draftTimer.current)

  const removeDraft = () => {
    cancelDraftSave()
    if (draftKey) clearDraft(draftKey)
    draftOffered.current = false
    setSavedDraft(undefined)
  }

  const scheduleDraftSave = () => {
    if (!draftKey || draftOffered.current) return

    cancelDraftSave()
    draftTimer.current = setTimeout(() => {
      // Back to the initial values: nothing left to keep
      if (isDeepEqual(latestForm.current.data, pristineRef.current)) {
        clearDraft(draftKey)
      } else {
        writeDraft(draftKey, getDraftData(latestForm.current))
      }
    }, currentForm.draftDelay ?? DRAFT_DELAY)
  }

  const commitForm = (nextForm: FormBuiltInterface<Data>) => {
    latestForm.current = nextForm
    setCurrentForm(nextForm)
    return nextForm
  }

  const handleChange = (formInput: FormInputInterface) => {
    if (formInput.readonly) return

    const valueChanged =
      !!formInput.name &&
      !isDeepEqual(
        getFormInputInForm(latestForm.current, formInput.name)?.value,
        formInput.value
      )

    let nextForm = updateFormByFormInput<Data>(latestForm.current, formInput)
    if (valueChanged) nextForm = reviseViolations(nextForm, formInput.name!)
    const updatedForm = commitForm(nextForm)

    if (valueChanged) {
      editedInputs.current.add(formInput.name!)
      scheduleValidation(formInput.name!)
      scheduleDraftSave()
      scheduleAsyncValidation(formInput.name!)
    }

    // "Saved" no longer describes the values once one of them changes
    setSubmitResult((result) => (result?.status === "success" ? undefined : result))

    onChange?.(updatedForm.data, updatedForm)
    if (updatedForm?.saveOnChange) {
      handleSubmitDebounced()
    }
  }

  const withViolations = (
    form: FormBuiltInterface<Data>,
    name: string,
    violations: ViolationInterface[]
  ) => {
    const current = getFormInputInForm(form, name)
    if (!current || (!current.violations?.length && !violations.length)) return form

    return updateFormByFormInput<Data>(form, { name, violations })
  }

  /** The validation delay of a field, `undefined` when it is not validated while typing. */
  const getValidationDelay = (form: FormBuiltInterface<Data>, name: string) => {
    const input = getFormInputInForm(form, name)
    if (!input || input.generatedValue || isFormInputHidden(input, form)) {
      return undefined
    }
    const formDelay = toDelay(form.validateOnChange)

    return toDelay(input.validateOnChange ?? form.validateOnChange, formDelay)
  }

  /** The edited field, and the fields that read it and were edited or show an error. */
  const getValidatedNames = (form: FormBuiltInterface<Data>, name: string) => [
    name,
    ...getFormInputsFromForm(form, false)
      .filter(
        (input) =>
          input.name !== name &&
          input.dependsOn?.includes(name) &&
          (input.violations?.length || editedInputs.current.has(input.name!))
      )
      .map((input) => input.name!),
  ]

  // What an edit changes at once, without waiting for the pause: the server's
  // violations are gone, and an error that no longer applies is cleared.
  const reviseViolations = (form: FormBuiltInterface<Data>, name: string) => {
    let revised = form

    getValidatedNames(form, name).forEach((inputName) => {
      const input = getFormInputInForm(revised, inputName)
      if (!input?.violations?.length) return

      if (
        serverViolations.current.delete(inputName) ||
        (inputName === name && asyncAnswers.current.delete(inputName))
      ) {
        revised = withViolations(revised, inputName, [])
        return
      }

      // An asynchronous validator is not run on each keystroke
      if (
        getValidationDelay(revised, inputName) === undefined ||
        asyncInputs.current.has(inputName)
      ) {
        return
      }

      const { violations, pending } = validateFormInput(
        input,
        inputName,
        revised.data
      )
      if (!violations.length && !pending) {
        revised = withViolations(
          revised,
          inputName,
          keptAsyncViolations(input, inputName)
        )
      }
    })

    return revised
  }

  /** The answer of `validateAsync` still true of the current value, as violations. */
  const keptAsyncViolations = (input: FormInputInterface, name: string) => {
    const answer = asyncAnswers.current.get(name)
    return answer && isDeepEqual(input.value, answer.value)
      ? [createViolation({ propertyPath: name, message: answer.message })]
      : []
  }

  const validateEdited = (names: string[]) => {
    const form = latestForm.current

    names
      .flatMap((name) => getValidatedNames(form, name))
      .forEach((name) => {
        const input = getFormInputInForm(form, name)
        if (!input || getValidationDelay(form, name) === undefined) return

        const sequence = sequences.current.get(name)
        const checked = validateFormInput(input, name, form.data)
        const { pending } = checked
        // The answer of validateAsync is not the business of these checks
        const violations = checked.violations.length
          ? checked.violations
          : keptAsyncViolations(input, name)

        if (!pending) {
          commitForm(withViolations(latestForm.current, name, violations))
          return
        }

        asyncInputs.current.add(name)
        if (violations.length) {
          commitForm(withViolations(latestForm.current, name, violations))
        }
        void pending.then((asyncViolations) => {
          // A later edit made this answer stale
          if (sequences.current.get(name) !== sequence) return
          commitForm(
            withViolations(latestForm.current, name, [
              ...violations,
              ...asyncViolations,
            ])
          )
        })
      })
  }

  // Fields that follow the form's pause share one debounced run
  const formDelay = toDelay(currentForm.validateOnChange) ?? VALIDATE_ON_CHANGE_DELAY
  const validateWaitingInputs = useDebounceCallback(() => {
    const names = [...waitingInputs.current]
    waitingInputs.current.clear()
    validateEdited(names)
  }, formDelay)

  const scheduleValidation = (name: string) => {
    const delay = getValidationDelay(latestForm.current, name)
    if (delay === undefined) return

    getValidatedNames(latestForm.current, name).forEach((inputName) =>
      sequences.current.set(inputName, (sequences.current.get(inputName) ?? 0) + 1)
    )

    const input = getFormInputInForm(latestForm.current, name)
    if (typeof input?.validateOnChange !== "number") {
      waitingInputs.current.add(name)
      validateWaitingInputs()
      return
    }

    // A field with a pause of its own is debounced on its own
    clearTimeout(timers.current.get(name))
    timers.current.set(
      name,
      setTimeout(() => {
        timers.current.delete(name)
        validateEdited([name])
      }, delay)
    )
  }

  const setValidating = (name: string, validating: boolean) => {
    const current = getFormInputInForm(latestForm.current, name)
    if (!current || !!current.validating === validating) return
    commitForm(updateFormByFormInput<Data>(latestForm.current, { name, validating }))
  }

  /** Calls `validateAsync` of the field now, and shows its answer unless it went stale. */
  const runAsyncValidation = (name: string): Promise<void> => {
    clearTimeout(asyncTimers.current.get(name))
    asyncTimers.current.delete(name)

    const form = latestForm.current
    const input = getFormInputInForm(form, name)
    const sequence = asyncSequences.current.get(name)
    const { validateAsync, value } = input ?? {}

    if (
      !input ||
      !validateAsync ||
      isEmptyValue(value) ||
      isFormInputHidden(input, form) ||
      validateFormInput(input, name, form.data).violations.length
    ) {
      setValidating(name, false)
      return Promise.resolve()
    }

    const run = (async () => {
      let message: string | null | void = null
      try {
        message = await validateAsync(value, form.data)
      } catch {
        // No answer: nothing to blame the user for
      }
      // A later edit made this answer stale
      if (asyncSequences.current.get(name) !== sequence) return

      asyncRuns.current.delete(name)
      if (!message) {
        asyncAnswers.current.delete(name)
        commitForm(
          updateFormByFormInput<Data>(latestForm.current, {
            name,
            validating: false,
          })
        )
        return
      }
      asyncAnswers.current.set(name, { value, message })
      commitForm(
        updateFormByFormInput<Data>(latestForm.current, {
          name,
          validating: false,
          violations: [createViolation({ propertyPath: name, message })],
        })
      )
    })()
    asyncRuns.current.set(name, run)

    return run
  }

  const scheduleAsyncValidation = (name: string) => {
    const input = getFormInputInForm(latestForm.current, name)
    if (!input?.validateAsync) return

    // Whatever was asked before is stale from now on
    asyncSequences.current.set(name, (asyncSequences.current.get(name) ?? 0) + 1)
    asyncRuns.current.delete(name)
    clearTimeout(asyncTimers.current.get(name))
    asyncTimers.current.set(
      name,
      setTimeout(
        () => void runAsyncValidation(name),
        input.validateAsyncDelay ?? VALIDATE_ASYNC_DELAY
      )
    )
    setValidating(name, true)
  }

  /** Waits for the `validateAsync` checks waiting for their pause or in flight. */
  const settleAsyncValidations = async () => {
    await Promise.all(
      [...new Set([...asyncTimers.current.keys(), ...asyncRuns.current.keys()])].map(
        (name) =>
          asyncTimers.current.has(name)
            ? runAsyncValidation(name)
            : asyncRuns.current.get(name)
      )
    )
  }

  useEffect(() => {
    const pendingTimers = timers.current
    const pendingAsyncTimers = asyncTimers.current
    return () => {
      pendingTimers.forEach(clearTimeout)
      pendingAsyncTimers.forEach(clearTimeout)
    }
  }, [])

  useEffect(() => cancelDraftSave, [])

  // A draft left by an earlier visit is offered once, on mount
  useEffect(() => {
    if (!draftKey) return
    const stored = readDraft<Data>(draftKey)
    if (!stored) return
    draftOffered.current = true
    setSavedDraft(stored)
  }, [draftKey])

  // Offered once the data is loaded: restoring earlier would be overwritten by it
  const draft: FormDraftInterface<Data> | undefined =
    savedDraft && isReady
      ? {
          data: savedDraft,
          restore: () => {
            draftOffered.current = false
            setSavedDraft(undefined)
            updateFormData(savedDraft)
            scheduleDraftSave()
          },
          discard: removeDraft,
        }
      : undefined

  // validateForm only knows the synchronous checks: the answers of
  // `validateAsync` still true of the current values are put back
  const keepAsyncAnswers = (form: FormBuiltInterface<Data>) => {
    let kept = form
    asyncAnswers.current.forEach(({ value, message }, name) => {
      const input = getFormInputInForm(kept, name)
      if (!input || input.violations?.length || !isDeepEqual(input.value, value)) {
        return
      }
      kept = withViolations(kept, name, [
        createViolation({ propertyPath: name, message }),
      ])
    })
    return kept
  }

  const validate = () => {
    serverViolations.current.clear()
    const validatedForm = commitForm(
      keepAsyncAnswers(validateForm(latestForm.current))
    )

    // Every sub-form runs, so that each one shows its own violations
    const subFormsValid = [...subForms.current]
      .map((validateSubForm) => validateSubForm())
      .every(Boolean)

    return !formHasError(validatedForm) && subFormsValid
  }

  const registerSubForm = (validateSubForm: () => boolean) => {
    subForms.current.add(validateSubForm)
    return () => {
      subForms.current.delete(validateSubForm)
    }
  }

  // A ref, not `isLoading`: the state only updates after the render, so a
  // second click in the same tick would still find the form idle.
  const isSubmitting = useRef(false)

  // Ignores a submission that arrives while another one is still running
  const handleSubmit = async () => {
    if (isSubmitting.current) return
    isSubmitting.current = true
    try {
      return await runSubmit()
    } finally {
      isSubmitting.current = false
    }
  }

  const runSubmit = async () => {
    isLoading.setTrue()
    setSubmitResult(undefined)

    // Only waits when a check is going on: the validation stays synchronous otherwise
    if (asyncTimers.current.size || asyncRuns.current.size) {
      await settleAsyncValidations()
    }

    if (!validate()) {
      isLoading.setFalse()
      setSubmitResult({ status: "error" })
      return
    }

    if (latestForm.current.errors === submitErrors.current) {
      commitForm({ ...latestForm.current, errors: [] })
    }

    const { onSubmit: formOnSubmit } = latestForm.current
    // Values typed while the submission runs are not the ones saved
    const savedData = latestForm.current.data
    let submittedData = getDataFromForm(latestForm.current, {
      withoutHiddenValues: true,
    })

    try {
      if (formOnSubmit) {
        // form.onSubmit may be sync or async, and may return nothing
        submittedData = (await formOnSubmit(submittedData)) ?? submittedData
      }

      await onSubmit?.(submittedData)
    } catch (error) {
      const apiError = getFormConfig().extractViolations(error)
      const failedForm = apiError
        ? commitForm(addErrorFromViolations(latestForm.current, apiError))
        : latestForm.current
      submitErrors.current = apiError ? failedForm.errors : undefined
      serverViolations.current = new Set(
        Object.keys(failedForm.inputs).filter(
          (key) => failedForm.inputs[key].violations?.length
        )
      )

      isLoading.setFalse()
      onError?.(error, failedForm)

      // Nobody to tell: the error is not swallowed
      if (!apiError && !onError) throw error
      return
    }

    // The record is now the one saved: its id (an `@id` returned by the API
    // after a creation) is kept for the next submission.
    commitForm({
      ...latestForm.current,
      originalData: { ...latestForm.current.originalData, ...submittedData },
    })
    setPristineData(savedData)
    removeDraft()

    isLoading.setFalse()
    setSubmitResult({ status: "success" })

    onSuccess.publish(submittedData)

    return submittedData
  }

  const handleSubmitDebounced = useDebounceCallback(handleSubmit, DEBOUNCE_DELAY)

  const updateFormData = (newData: Partial<Data>, partial = true) => {
    const data = (
      partial ? { ...latestForm.current.data, ...newData } : newData
    ) as Data
    const updatedForm = commitForm(updateForm(latestForm.current, data, partial))
    onChange?.(updatedForm.data, updatedForm)
  }

  // Effets
  const loadData = useEffectCallback(() => {
    if (isReady) return

    const dataLoader = asyncData ?? form.getData

    if (!dataLoader) {
      setIsReady(true)
      return
    }

    if (isFetching.current) {
      return
    }

    isFetching.current = true

    dataLoader()
      .then((data) => {
        updateFormData({ ...latestForm.current.data, ...data }, false)
        setPristineData(latestForm.current.data)
      })
      .catch((error: unknown) => {
        setLoadError(error)
        commitForm({
          ...latestForm.current,
          errors: [translate("Unable to load the data")],
        })
        onLoadError?.(error)
      })
      .finally(() => {
        isFetching.current = false
        setIsReady(true)
      })
  })

  useEffect(() => {
    loadData()
  }, [loadData, currentForm.id])

  const updateFormHandler = (newForm: FormInterface): FormBuiltInterface => {
    const data = { ...latestForm.current.data, ...newForm.data }
    const updatedForm = commitForm(updateForm(newForm as FormBuiltInterface, data))

    onChange?.(updatedForm.data, updatedForm)

    return updatedForm
  }

  const reset = () => {
    const resetForm = upsertForm(latestForm.current, pristineData, {
      partial: false,
      keepOriginalData: true,
    })
    const updatedForm = commitForm({
      ...resetForm,
      errors: [],
      inputs: Object.fromEntries(
        Object.entries(resetForm.inputs).map(([key, input]) => [
          key,
          { ...input, violations: [] },
        ])
      ),
    })
    submitErrors.current = undefined
    serverViolations.current.clear()
    editedInputs.current.clear()
    removeDraft()
    setSubmitResult(undefined)

    onChange?.(updatedForm.data, updatedForm)
  }

  const isDirty = useMemo(
    () => !isDeepEqual(currentForm.data, pristineData),
    [currentForm.data, pristineData]
  )

  useEffect(() => {
    if (!warnOnLeave || !isDirty) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // Still required by some browsers to show the prompt
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [warnOnLeave, isDirty])

  const renderedForm = useMemo(
    () =>
      currentForm.loading === isLoading.value
        ? currentForm
        : { ...currentForm, loading: isLoading.value },
    [currentForm, isLoading.value]
  )

  return {
    isLoading,
    parentFormContext,
    onSuccess: onSuccess,
    updateForm: updateFormHandler,
    ready: isReady,
    loadError,
    submitResult,
    onChange: handleChange,
    onSubmit: handleSubmit,
    form: renderedForm,
    updateData: updateFormData,
    validate,
    registerSubForm,
    isDirty,
    reset,
    draft,
  }
}
