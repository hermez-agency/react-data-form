import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import useForm, { UseFormParams } from "@/form/hook/useForm"

const wrapper = ({ children }: { children: React.ReactNode }) => <>{children}</>

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

function setup(params: UseFormParams) {
  const hook = renderHook(() => useForm(params), { wrapper })
  const type = (name: string, value: unknown) =>
    act(() => {
      hook.result.current.onChange({
        ...hook.result.current.form.inputs[name],
        value,
      })
    })
  const input = (name: string) => hook.result.current.form.inputs[name]
  return { ...hook, type, input }
}

describe("useForm validateAsync", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("debounces the call, shows the checking state, then the message", async () => {
    const validateAsync = vi.fn(async () => "Already taken")
    const { type, input } = setup({
      form: { inputs: { email: { validateAsync } } },
      data: { email: "" },
    })

    type("email", "a")
    type("email", "ab")
    expect(input("email").validating).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(499))
    expect(validateAsync).not.toHaveBeenCalled()

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(validateAsync).toHaveBeenCalledTimes(1)
    expect(validateAsync).toHaveBeenCalledWith("ab", { email: "ab" })
    expect(input("email").validating).toBe(false)
    expect(input("email").violations?.map((v) => v.message)).toEqual([
      "Already taken",
    ])
  })

  it("ignores an answer made stale by a later edit", async () => {
    const first = deferred<string | null>()
    const validateAsync = vi
      .fn<(value: string) => Promise<string | null>>()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(null)
    const { type, input } = setup({
      form: { inputs: { email: { validateAsync } } },
      data: { email: "" },
    })

    type("email", "taken@x.io")
    await act(() => vi.advanceTimersByTimeAsync(500))
    type("email", "free@x.io")
    await act(async () => first.resolve("Already taken"))
    expect(input("email").violations ?? []).toEqual([])
    expect(input("email").validating).toBe(true)

    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(input("email").validating).toBe(false)
    expect(input("email").violations ?? []).toEqual([])
  })

  it("clears the message as soon as the field is edited", async () => {
    const { type, input } = setup({
      form: { inputs: { email: { validateAsync: async () => "Already taken" } } },
      data: { email: "" },
    })
    type("email", "a@x.io")
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(input("email").violations).toHaveLength(1)

    type("email", "b@x.io")
    expect(input("email").violations).toEqual([])
  })

  it("makes the submission wait for the check and blocks on its message", async () => {
    const answer = deferred<string | null>()
    const onSubmit = vi.fn()
    const { type, input, result } = setup({
      form: { inputs: { email: { validateAsync: () => answer.promise } } },
      data: { email: "" },
      onSubmit,
    })

    type("email", "a@x.io")
    let submitted!: Promise<unknown>
    act(() => {
      submitted = result.current.onSubmit()
    })
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(onSubmit).not.toHaveBeenCalled()

    await act(async () => answer.resolve("Already taken"))
    await act(async () => {
      await submitted
    })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(input("email").violations?.map((v) => v.message)).toEqual([
      "Already taken",
    ])
  })

  it("submits when the check answers null, without waiting for the pause", async () => {
    const onSubmit = vi.fn()
    const { type, result } = setup({
      form: { inputs: { email: { validateAsync: async () => null } } },
      data: { email: "" },
      onSubmit,
    })

    type("email", "a@x.io")
    await act(async () => {
      await result.current.onSubmit()
    })
    expect(onSubmit).toHaveBeenCalledWith({ email: "a@x.io" })
  })

  it("does not call the API for an empty value or when another check fails", async () => {
    const validateAsync = vi.fn(async () => null)
    const { type, input } = setup({
      form: {
        inputs: {
          a: { validateAsync },
          b: {
            validateAsync,
            validator: () => {
              throw new Error("Nope")
            },
            validateOnChange: true,
          },
        },
      },
      data: { a: "x", b: "" },
    })
    type("a", "")
    type("b", "y")
    await act(() => vi.advanceTimersByTimeAsync(2000))
    expect(validateAsync).not.toHaveBeenCalled()
    expect(input("a").validating).toBe(false)
    expect(input("b").validating).toBe(false)
  })

  it("keeps the message when validateOnChange validates the field afterwards", async () => {
    const { type, input } = setup({
      form: {
        validateOnChange: true,
        inputs: {
          email: { validateAsync: async () => "Already taken" },
          other: {},
        },
      },
      data: { email: "", other: "" },
    })

    type("email", "a@x.io")
    await act(() => vi.advanceTimersByTimeAsync(600))
    expect(input("email").violations).toHaveLength(1)

    // The pause of validateOnChange (1 s) ends after the answer
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(input("email").violations?.map((v) => v.message)).toEqual([
      "Already taken",
    ])
  })

  it("keeps the message when a field it is a dependency of is edited", async () => {
    const { type, input } = setup({
      form: {
        validateOnChange: true,
        inputs: {
          email: { validateAsync: async () => "Already taken" },
          confirm: { dependsOn: ["email"] },
        },
      },
      data: { email: "", confirm: "" },
    })

    type("email", "a@x.io")
    await act(() => vi.advanceTimersByTimeAsync(2500))
    type("confirm", "x")
    await act(() => vi.advanceTimersByTimeAsync(2000))
    expect(input("email").violations?.map((v) => v.message)).toEqual([
      "Already taken",
    ])
  })
})
