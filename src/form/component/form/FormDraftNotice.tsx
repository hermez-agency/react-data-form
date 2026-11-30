import { Trans } from "react-mini-i18n"
import { Text } from "@/ui/Text"
import { Button } from "@/ui/button"
import useFormContext from "@/form/provider/useFormContext"

/** Offers the draft saved by an earlier visit: restore it or throw it away. */
export default function FormDraftNotice() {
  const { draft } = useFormContext()

  if (!draft) return null

  return (
    <div role="status" className="flex flex-wrap items-center gap-2">
      <Text variant="p">
        <Trans>An unsaved draft was found.</Trans>
      </Text>
      <Button type="button" size="sm" onClick={draft.restore}>
        <Trans>Restore the draft</Trans>
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={draft.discard}>
        <Trans>Discard the draft</Trans>
      </Button>
    </div>
  )
}
