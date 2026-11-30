import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import useForm from "@/form/hook/useForm"

const KEY = "react-data-form:draft:k"
const wrapper = ({ children }: { children: React.ReactNode }) => <>{children}</>

const form = {
  draftKey: "k",
  inputs: { name: {}, password: { type: "password" }, token: { sensitive: true } },
}

function setup(onSubmit?: () => void) {
  const hook = renderHook(() => useForm({ form, onSubmit }), { wrapper })
  const type = (name: string, value: unknown) =>
    act(() => {
      hook.result.current.onChange({
        ...hook.result.current.form.inputs[name],
        value,
      })
    })
  return { ...hook, type }
}

describe("useForm draft", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it("saves after a pause, without the sensitive inputs", () => {
    const { type } = setup()
    type("name", "Ada")
    type("password", "secret")
    type("token", "abc")
    expect(localStorage.getItem(KEY)).toBeNull()
    act(() => void vi.advanceTimersByTime(1000))
    expect(JSON.parse(localStorage.getItem(KEY)!).data).toEqual({ name: "Ada" })
  })

  it("offers an existing draft, restores it", () => {
    localStorage.setItem(KEY, JSON.stringify({ data: { name: "Ada" } }))
    const { result } = setup()
    expect(result.current.draft?.data).toEqual({ name: "Ada" })
    act(() => result.current.draft!.restore())
    expect(result.current.form.data.name).toBe("Ada")
    expect(result.current.draft).toBeUndefined()
  })

  it("discards a draft", () => {
    localStorage.setItem(KEY, JSON.stringify({ data: { name: "Ada" } }))
    const { result } = setup()
    act(() => result.current.draft!.discard())
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(result.current.draft).toBeUndefined()
  })

  it("removes the draft after a successful submit", async () => {
    const { result, type } = setup(() => {})
    type("name", "Ada")
    act(() => void vi.advanceTimersByTime(1000))
    expect(localStorage.getItem(KEY)).not.toBeNull()
    await act(async () => void (await result.current.onSubmit()))
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it("removes the draft on reset, even with a save pending", () => {
    const { result, type } = setup()
    type("name", "Ada")
    act(() => void vi.advanceTimersByTime(1000))
    type("name", "Bob")
    act(() => result.current.reset())
    act(() => void vi.advanceTimersByTime(2000))
    expect(localStorage.getItem(KEY)).toBeNull()
  })
})
