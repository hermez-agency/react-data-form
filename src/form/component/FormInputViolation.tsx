import { FormInputInterface } from "@/form/FormInputInterface"
import { memo } from "react"
import { FieldError } from "@/ui/field"
import ViolationInterface from "@/form/Violation"
import { translate } from "react-mini-i18n"

interface FormInputViolationPropsInterface {
  formInput?: FormInputInterface
}

function FormInputViolation({ formInput }: FormInputViolationPropsInterface) {
  if (!formInput) return null

  return (
    <>
      {formInput.validating && (
        <p role="status" className="text-sm text-muted-foreground">
          {translate("Checking…")}
        </p>
      )}
      {formInput?.violations?.map((msg, idx) => (
        <ViolationLine key={`${idx}-${msg}`} violation={msg} />
      ))}
    </>
  )
}

function ViolationLine({ violation }: { violation?: ViolationInterface }) {
  if (!violation) return null
  return <FieldError>{violation.message}</FieldError>
}

export default memo(FormInputViolation)
