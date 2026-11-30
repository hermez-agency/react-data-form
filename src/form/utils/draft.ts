import {
  FormBuiltInterface,
  FormInterface,
  FormInterfaceValueType,
} from "@/form/FormInterface"
import { FormInputInterface } from "@/form/FormInputInterface"
import getFormInputsFromForm from "@/form/utils/getFormInputsFromForm"

const STORAGE_PREFIX = "react-data-form:draft:"

/** Whether the value of the input must never reach the storage. */
export function isSensitiveInput(input: FormInputInterface) {
  return input.sensitive ?? input.type === "password"
}

/** The values of the form that may be stored: the sensitive inputs are left out. */
export function getDraftData<Data extends FormInterfaceValueType>(
  form: FormInterface<Data> | FormBuiltInterface<Data>
): Partial<Data> {
  const draft: Record<string, unknown> = {}

  getFormInputsFromForm(form as FormInterface, false).forEach((input) => {
    if (!input.name || isSensitiveInput(input) || input.value === undefined) return
    draft[input.name] = input.value
  })

  return draft as Partial<Data>
}

function getStorage() {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage
  } catch {
    // Access denied (privacy mode, sandboxed frame)
    return undefined
  }
}

export function readDraft<Data extends FormInterfaceValueType>(
  key: string
): Partial<Data> | undefined {
  try {
    const raw = getStorage()?.getItem(STORAGE_PREFIX + key)
    if (!raw) return undefined
    const { data } = JSON.parse(raw)

    return data && typeof data === "object" ? data : undefined
  } catch {
    return undefined
  }
}

export function writeDraft(key: string, data: object) {
  try {
    getStorage()?.setItem(STORAGE_PREFIX + key, JSON.stringify({ data }))
  } catch {
    // Quota exceeded or value not serializable: the draft is a convenience
  }
}

export function clearDraft(key: string) {
  try {
    getStorage()?.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Nothing to clear
  }
}
