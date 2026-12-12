// ---------------------------------------------------------------------------
// Comunicarea cu backend-ul de comenzi.
//
// Fără VITE_ORDER_API_URL → mod demonstrativ: comanda NU pleacă nicăieri, iar plata
// se simulează în interfață. Cu VITE_ORDER_API_URL setat, se apelează backend-ul real:
//
//   POST {API}/orders   corp: OrderRequest (fără preț!)
//   → 200 { orderId, total, paymentUrl }   paymentUrl = pagina de plată Netopia
//   → 400 { errors: OrderErrors }
//
// Backend-ul trebuie să ruleze validateOrder() și quoteOrder() din src/lib/order.ts,
// să salveze comanda cu status „pending”, să pornească plata la Netopia și să
// confirme plata prin notificarea IPN. După plată, Netopia trimite clientul înapoi la
//   {site}/?comanda={orderId}&plata=succes  (sau plata=esuat)
// ---------------------------------------------------------------------------

import { quoteOrder, type OrderErrors, type OrderRequest } from './order'

const API_URL = (import.meta.env.VITE_ORDER_API_URL as string | undefined)?.replace(/\/$/, '')

export const DEMO_MODE = !API_URL

export interface CreateOrderResult {
  orderId: string
  total: number
  /** Adresa de plată Netopia; null în modul demonstrativ */
  paymentUrl: string | null
}

export class OrderValidationError extends Error {
  constructor(public errors: OrderErrors) {
    super('Comanda conține câmpuri invalide.')
  }
}

function demoOrderId(): string {
  return `ODT-${Date.now().toString(36).toUpperCase().slice(-6)}`
}

export async function createOrder(order: OrderRequest): Promise<CreateOrderResult> {
  if (!API_URL) {
    await new Promise((r) => setTimeout(r, 700))
    return { orderId: demoOrderId(), total: quoteOrder(order).total, paymentUrl: null }
  }

  const res = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  })
  if (res.status === 400) {
    const body = (await res.json().catch(() => ({}))) as { errors?: OrderErrors }
    throw new OrderValidationError(body.errors ?? {})
  }
  if (!res.ok) throw new Error(`Serverul a răspuns cu ${res.status}`)
  return (await res.json()) as CreateOrderResult
}

export type PaymentReturn = { orderId: string; status: 'success' | 'failed' }

/** Citește parametrii cu care Netopia trimite clientul înapoi pe site. */
export function readPaymentReturn(search: string = window.location.search): PaymentReturn | null {
  const params = new URLSearchParams(search)
  const orderId = params.get('comanda')
  const plata = params.get('plata')
  if (!orderId || (plata !== 'succes' && plata !== 'esuat')) return null
  return { orderId, status: plata === 'succes' ? 'success' : 'failed' }
}
