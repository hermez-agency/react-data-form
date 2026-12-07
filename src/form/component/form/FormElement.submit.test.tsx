import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import FormElement from "@/form/component/form/FormElement"
import useForm from "@/form/hook/useForm"

function SubmitForm({ onSubmit }: { onSubmit: () => Promise<void> }) {
  const formContext = useForm({
    form: {
      label: { submit: "Send" },
      inputs: { name: { label: "Name" } },
    },
    data: { name: "Alice" },
    onSubmit,
  })
  return <FormElement {...formContext} />
}

describe("FormElement submission", () => {
  it("keeps the form mounted and shows a loader on the submit button while submitting", async () => {
    let release: () => void = () => {}
    const pending = new Promise<void>((resolve) => (release = resolve))
    render(<SubmitForm onSubmit={() => pending} />)

    const input = screen.getByDisplayValue("Alice")
    const submit = screen.getByRole("button", { name: "Send" })
    fireEvent.click(submit)

    await waitFor(() => expect(submit).toBeDisabled())
    expect(submit).toHaveAttribute("aria-busy", "true")
    // Same DOM node: the form was not unmounted, the typed value is still there.
    expect(screen.getByDisplayValue("Alice")).toBe(input)
    expect(input).toBeInTheDocument()

    release()
    await waitFor(() => expect(submit).not.toBeDisabled())
    expect(submit).toHaveAttribute("aria-busy", "false")
    expect(screen.getByDisplayValue("Alice")).toBe(input)
  })

  it("shows the violations of a rejected onSubmit under their field", async () => {
    render(
      <SubmitForm
        onSubmit={() =>
          Promise.reject({
            violations: [{ propertyPath: "name", message: "Already taken" }],
          })
        }
      />
    )

    const submit = screen.getByRole("button", { name: "Send" })
    fireEvent.click(submit)

    expect(await screen.findByText("Already taken")).toBeInTheDocument()
    await waitFor(() => expect(submit).not.toBeDisabled())
  })
})

describe("FormElement double submission", () => {
  it("calls onSubmit once for a double click, and again once it is done", async () => {
    let release: () => void = () => {}
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (release = resolve)))
    render(<SubmitForm onSubmit={onSubmit} />)

    const submit = screen.getByRole("button", { name: "Send" })
    // Both clicks land before React re-renders the button as disabled
    act(() => {
      submit.click()
      submit.click()
    })

    await waitFor(() => expect(submit).toBeDisabled())
    expect(submit).toHaveAttribute("aria-busy", "true")
    fireEvent.click(submit)
    expect(onSubmit).toHaveBeenCalledTimes(1)

    release()
    await waitFor(() => expect(submit).not.toBeDisabled())
    fireEvent.click(submit)
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    release()
  })

  it("calls onSubmit once for a repeated Enter on the focused submit button", async () => {
    let release: () => void = () => {}
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (release = resolve)))
    render(<SubmitForm onSubmit={onSubmit} />)

    const submit = screen.getByRole("button", { name: "Send" })
    submit.focus()
    // A keyboard Enter on a button fires a click each time it is pressed
    await userEvent.keyboard("{Enter}{Enter}{Enter}")

    expect(onSubmit).toHaveBeenCalledTimes(1)
    release()
    await waitFor(() => expect(submit).not.toBeDisabled())
  })
})
