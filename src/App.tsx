import { useCallback, useState } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import CakeCanvas from './components/CakeCanvas'
import ConfiguratorPanel from './components/ConfiguratorPanel'
import SummaryModal from './components/SummaryModal'
import { DEFAULT_CONFIG, normalizeConfig, type CakeConfig } from './types/cake'

export default function App() {
  const [config, setConfig] = useState<CakeConfig>(DEFAULT_CONFIG)
  const [summaryOpen, setSummaryOpen] = useState(false)

  // Orice modificare trece prin normalizeConfig: dacă forma nu e „Rotund",
  // numărul de niveluri revine automat la 1.
  const updateConfig = useCallback((patch: Partial<CakeConfig>) => {
    setConfig((prev) => normalizeConfig({ ...prev, ...patch }))
  }, [])

  const closeSummary = useCallback(() => setSummaryOpen(false), [])

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-ink">
      <Navbar />

      <main className="flex-1">
        <section className="px-4 pb-6 pt-10 text-center sm:px-6 sm:pt-14">
          <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl lg:text-5xl">
            Configurator Tort Personalizat
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate2 sm:text-base">
            Creează-ți propriul tort artizanal și vizualizează-l în timp real
          </p>
        </section>

        <section className="mx-auto grid max-w-[1320px] gap-6 px-4 pb-4 sm:px-6 lg:grid-cols-[58fr_42fr]">
          {/* Stânga: studio 3D */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="h-[440px] overflow-hidden rounded-2xl border border-line bg-studio sm:h-[560px] lg:h-[calc(100vh-8rem)] lg:max-h-[760px] lg:min-h-[520px]">
              <CakeCanvas config={config} />
            </div>
          </div>

          {/* Dreapta: pașii configuratorului */}
          <ConfiguratorPanel
            config={config}
            onChange={updateConfig}
            onOpenSummary={() => setSummaryOpen(true)}
          />
        </section>
      </main>

      <Footer />

      <SummaryModal open={summaryOpen} config={config} onClose={closeSummary} />
    </div>
  )
}
