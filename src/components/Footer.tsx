import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { OdetteLogo } from './Navbar'

const QUICK_LINKS = ['Acasă', 'Meniu', 'Configurator Tort', 'Ofertă evenimente', 'Contact']

export default function Footer() {
  return (
    <footer className="mt-16 w-full bg-royal text-white">
      <div className="mx-auto grid max-w-[1360px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <OdetteLogo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">
            Torturi și deserturi artizanale, făcute cu ingrediente de calitate și multă pasiune, în inima
            Clujului.
          </p>
        </div>

        <div>
          <h3 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold">
            <Clock size={18} /> Program
          </h3>
          <ul className="space-y-2 text-sm text-white/85">
            <li>Luni – Vineri 09:00 – 19:00</li>
            <li>Sâmbătă 08:00 – 12:00</li>
            <li className="text-white/60">Duminică închis</li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-serif text-lg font-semibold">Contact</h3>
          <ul className="space-y-3 text-sm text-white/85">
            <li className="flex items-start gap-2">
              <Phone size={16} className="mt-0.5 shrink-0" />
              <a href="tel:+40756157067" className="hover:underline">
                +40 756 157 067
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Mail size={16} className="mt-0.5 shrink-0" />
              <a href="mailto:odette.confiserie@gmail.com" className="break-all hover:underline">
                odette.confiserie@gmail.com
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0" />
              <span>Strada Câmpului 133, Cluj-Napoca</span>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-serif text-lg font-semibold">Link-uri Rapide</h3>
          <ul className="space-y-2 text-sm text-white/85">
            {QUICK_LINKS.map((l) => (
              <li key={l}>
                <a href="#" className="hover:underline">
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto max-w-[1360px] px-4 py-4 text-xs text-white/60 sm:px-6">
          © {new Date().getFullYear()} Odette Confiserie. Toate drepturile rezervate.
        </div>
      </div>
    </footer>
  )
}
