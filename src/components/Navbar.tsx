import { useState } from 'react'
import { Menu, X } from 'lucide-react'

export function SwanEmblem({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* cap și gât */}
      <path d="M40 10c-5-3-11 0-11 6 0 5 4 7 4 12 0 3-2 5-5 6" />
      {/* cioc */}
      <path d="M40 10l6 2.5-5 2.5" />
      {/* corp */}
      <path d="M28 34c-8 1-14 6-15 13 5-3 10-4 15-3 8 1 15 1 21-5 3-3 4-7 3-11-6 6-14 5-24 6z" />
      {/* aripă */}
      <path d="M26 40c5 1 10 0 14-3" />
      {/* apă */}
      <path d="M10 54c5 2 10 2 15 0s10-2 15 0 10 2 14 0" />
    </svg>
  )
}

export function OdetteLogo({ className = '' }: { className?: string }) {
  return (
    <a href="#" className={`flex items-center gap-3 text-white ${className}`} aria-label="Odette Confiserie">
      <SwanEmblem />
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[28px] italic font-semibold tracking-wide">Odette</span>
        <span className="mt-0.5 text-[10px] uppercase tracking-[0.35em] text-white/80">Confiserie</span>
      </span>
    </a>
  )
}

const LINKS = [
  { label: 'Acasă', href: '#', active: false },
  { label: 'Meniu', href: '#', active: false },
  { label: 'Configurator Tort', href: '#', active: true },
  { label: 'Ofertă evenimente', href: '#', active: false },
  { label: 'Contact', href: '#', active: false },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 w-full bg-royal text-white shadow-md">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between px-4 sm:px-6">
        <OdetteLogo />

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigare principală">
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className={`relative py-1 text-sm font-medium transition-opacity hover:opacity-100 ${
                l.active ? 'opacity-100' : 'opacity-85'
              }`}
            >
              {l.label}
              {l.active && (
                <span className="absolute -bottom-1 left-0 h-[2px] w-full rounded-full bg-white" />
              )}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <span className="rounded-full border border-white bg-crimson px-4 py-1.5 text-xs font-semibold tracking-wide">
            Personalizat
          </span>
          <span className="text-sm font-semibold">Ro</span>
        </div>

        <button
          type="button"
          className="rounded-full p-2 hover:bg-white/10 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Închide meniul' : 'Deschide meniul'}
          aria-expanded={open}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/15 bg-royal lg:hidden">
          <nav className="mx-auto flex max-w-[1320px] flex-col px-4 py-3 sm:px-6" aria-label="Navigare mobilă">
            {LINKS.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className={`rounded-lg px-2 py-3 text-sm font-medium ${
                  l.active ? 'bg-white/10 underline underline-offset-4' : ''
                }`}
              >
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-4 px-2 py-2">
              <span className="rounded-full border border-white bg-crimson px-4 py-1.5 text-xs font-semibold">
                Personalizat
              </span>
              <span className="text-sm font-semibold">Ro</span>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
