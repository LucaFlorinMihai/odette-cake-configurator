# Odette Confiserie — Configurator Tort 3D

Vite + React + TypeScript + Tailwind CSS + React Three Fiber (100% procedural, fără asset-uri externe).

## Pornire

```bash
npm install
npm run dev      # dezvoltare
npm test         # teste (Vitest)
npm run build    # build de producție (dist/)
```

## Structură

| Fișier | Ce conține |
|---|---|
| `src/data/prices.json` | **Toate prețurile.** Valorile sunt PROVIZORII, de confirmat cu Odette. Tarifele de livrare sunt cele de pe site. |
| `src/types/cake.ts` | Opțiunile tortului, greutate/porții, `calculatePrice`, `parseCakeConfig` |
| `src/lib/order.ts` | Datele comenzii, `validateOrder`, `quoteOrder` (tort + livrare) |
| `src/lib/api.ts` | Trimiterea comenzii la backend, sau modul demonstrativ |
| `src/components/CheckoutModal.tsx` | Formularul de comandă, plata (simulată în demo) și rezultatul |

`cake.ts` și `order.ts` nu depind de React sau Three.js: pot fi importate și pe server.

## Calculul prețului

```
preț tort = greutate (kg) × preț/kg al aromei + suplimente (formă, niveluri, decor, culoare, toppinguri)
total     = preț tort + livrare (gratuită peste 250 lei; altfel 15 lei Cluj / 25 lei în afara orașului)
```

Greutatea crește cu numărul de niveluri: fiecare nivel cântărește proporțional cu raza² × înălțimea lui.

## Plata online (Netopia)

Fără `VITE_ORDER_API_URL` (vezi `.env.example`), aplicația rulează în **mod demonstrativ**:
comanda nu pleacă nicăieri, iar plata se simulează cu două butoane.

Contractul pe care trebuie să-l respecte backend-ul:

1. `POST {VITE_ORDER_API_URL}/orders` cu `OrderRequest` (fără preț).
2. Serverul rulează `validateOrder()`. Dacă nu trece, răspunde `400 { errors }`.
3. Serverul calculează suma cu `quoteOrder()`. **Nu folosește niciodată un preț trimis de browser.**
4. Salvează comanda cu status `pending`, pornește plata la Netopia (cheile stau doar pe server)
   și răspunde `200 { orderId, total, paymentUrl }`. Browserul redirecționează clientul la `paymentUrl`.
5. Netopia confirmă plata prin notificarea IPN. Serverul marchează comanda `paid` sau `failed`
   și trimite e-mailurile de confirmare.
6. Pagina de întoarcere de la Netopia: `{site}/?comanda={orderId}&plata=succes` (sau `plata=esuat`).
   Configuratorul deschide automat ecranul de rezultat.
