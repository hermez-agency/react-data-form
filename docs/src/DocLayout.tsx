import type { ReactNode } from "react"
import { cn } from "@/ui/cn"
import { currentPageId, pageHref, pages } from "./pages"

/**
 * The shell every documentation page renders inside.
 *
 * It reads the menu off the current scope and builds its links with
 * `generateLink`, so the sidebar goes through the same routing as the views —
 * which is what keeps every page addressable in query mode.
 */
export function DocLayout({ children }: { children: ReactNode }) {
  const current = currentPageId()

  return (
    <div className="mx-auto flex min-h-full max-w-6xl gap-8 px-4 lg:px-8">
      <nav className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-56 lg:shrink-0 lg:py-14">
        <a href={pageHref("overview")} className="font-semibold tracking-tight">
          react-data-form
        </a>
        <p className="mt-1 text-xs text-muted-foreground">
          Every example below runs
        </p>

        {/* Brand Assets styles the entries of a sidebar menu, the active one
            included, off these two attributes (hermez.css). */}
        <ul data-slot="sidebar-menu" className="mt-6 space-y-1 text-sm">
          {pages.map((item) => {
            const href = pageHref(item.id)
            const active = item.id === current
            const Icon = item.icon

            return (
              <li key={item.id}>
                <a
                  href={href}
                  data-active={active || undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-1.5",
                    active ? "font-medium" : "text-muted-foreground"
                  )}
                >
                  {Icon && <Icon className="size-4 shrink-0" />}
                  {item.name}
                </a>
              </li>
            )
          })}
        </ul>

        <a
          className="mt-8 block px-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          href="https://github.com/hermez-agency/react-data-form"
        >
          GitHub
        </a>
      </nav>

      <main className="min-w-0 flex-1 py-8 lg:py-14">
        <MobileMenu />
        {children}
      </main>
    </div>
  )
}

function MobileMenu() {
  return (
    <nav className="mb-8 flex flex-wrap gap-2 text-sm lg:hidden">
      {pages.map((item) => (
        <a
          key={item.id}
          href={pageHref(item.id)}
          className="rounded-md border border-border px-3 py-1.5"
        >
          {item.name}
        </a>
      ))}
    </nav>
  )
}

/** A titled block of prose, the unit every documentation page is built from. */
export function Section({
  title,
  intro,
  children,
}: {
  title: string
  intro?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="mb-12">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-muted-foreground">{intro}</p>}
      <div className="prose-docs mt-4 max-w-2xl">{children}</div>
    </section>
  )
}

export function PageHeader({ title, intro }: { title: string; intro: ReactNode }) {
  return (
    <header className="mb-10">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{intro}</p>
    </header>
  )
}

export function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="not-prose my-4 overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 text-sm leading-relaxed">
      <code>{children}</code>
    </pre>
  )
}

/** Frames a live example, so it reads as something running rather than quoted. */
export function LiveExample({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl border border-border bg-card">
      <p className="border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <div className="p-4">{children}</div>
    </div>
  )
}
