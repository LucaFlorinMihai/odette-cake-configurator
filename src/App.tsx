import { Suspense, lazy, useCallback, useState } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ConfiguratorPanel from './components/ConfiguratorPanel'
import SummaryModal from './components/SummaryModal'
import CheckoutModal from './components/CheckoutModal'
import { readPaymentReturn, type PaymentReturn } from './lib/api'
import { DEFAULT_CONFIG, normalizeConfig, type CakeConfig } from './types/cake'

// Three.js e mare (~1 MB): scena 3D se încarcă separat, după restul paginii.
const CakeCanvas = lazy(() => import('./components/CakeCanvas'))

function CanvasFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center" role="status">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-royal/20 border-t-royal" aria-hidden="true" />
      <span className="sr-only">Se încarcă previzualizarea 3D…</span>
    </div>
  )
}

export default function App() {
  const [config, setConfig] = useState<CakeConfig>(DEFAULT_CONFIG)
  const [summaryOpen, setSummaryOpen] = useState(false)
  // Când clientul revine de la Netopia (?comanda=…&plata=…), deschidem direct rezultatul plății.
  const [paymentReturn] = useState<PaymentReturn | null>(() => readPaymentReturn())
  const [checkoutOpen, setCheckoutOpen] = useState(paymentReturn !== null)

  // Orice modificare trece prin normalizeConfig: dacă forma nu e „Rotund",
  // numărul de niveluri revine automat la 1.
  const updateConfig = useCallback((patch: Partial<CakeConfig>) => {
    setConfig((prev) => normalizeConfig({ ...prev, ...patch }))
  }, [])

  const closeSummary = useCallback(() => setSummaryOpen(false), [])
  const resetConfig = useCallback(() => setConfig(DEFAULT_CONFIG), [])
  const openCheckout = useCallback(() => {
    setSummaryOpen(false)
    setCheckoutOpen(true)
  }, [])
  const closeCheckout = useCallback(() => {
    setCheckoutOpen(false)
    // Scoatem parametrii plății din adresă, ca un refresh să nu redeschidă rezultatul.
    if (paymentReturn) window.history.replaceState(null, '', window.location.pathname)
  }, [paymentReturn])

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-ink">
      <Navbar />

      <main className="flex-1">
        <section className="px-4 pb-6 pt-10 text-center sm:px-6 sm:pt-14">
          <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl lg:text-5xl">
            Configurator Tort Personalizat
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate2 sm:text-base">
            Personalizează fiecare detaliu și explorează interiorul tortului tău în 3D
          </p>
        </section>

        <section className="mx-auto grid max-w-[1360px] gap-6 px-4 pb-4 sm:px-6 lg:grid-cols-[56fr_44fr]">
          {/* Stânga: studio 3D lipicios */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            {/* Scenă deschisă, fără cadru: tortul se contopește aerisit cu pagina */}
            <div className="h-[440px] overflow-hidden rounded-2xl bg-studio sm:h-[520px] lg:h-[660px]">
              <Suspense fallback={<CanvasFallback />}>
                <CakeCanvas config={config} onChange={updateConfig} />
              </Suspense>
            </div>
          </div>

          {/* Dreapta: pașii configuratorului */}
          <ConfiguratorPanel
            config={config}
            onChange={updateConfig}
            onOpenSummary={() => setSummaryOpen(true)}
            onReset={resetConfig}
          />
        </section>
      </main>

      <Footer />

      <SummaryModal open={summaryOpen} config={config} onClose={closeSummary} onCheckout={openCheckout} />
      {checkoutOpen && (
        <CheckoutModal open config={config} onClose={closeCheckout} paymentReturn={paymentReturn} />
      )}
    </div>
  )
}
