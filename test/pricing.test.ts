import { describe, expect, test } from 'bun:test'
import { dollars, planConfig, PRODUCTS } from '../src/plans.ts'
import { createApp } from '../src/server.ts'

// Signed out, /pricing and /plans read no table: a store that knows no session is enough.
const store = { session: async () => null }
const plans = planConfig({ COINPAY_API_KEY: 'cp_key', COINPAY_BUSINESS_ID: 'biz', COINPAY_WEBHOOK_SECRET: 'whsec', COINPAY_API_URL: 'https://coinpay.test' })
const app = createApp({ store, key: 'k'.repeat(40), plans } as unknown as Parameters<typeof createApp>[0])
const headers = { host: 'deadman.switch', 'x-forwarded-proto': 'https', 'x-moshpit-name': 'deadman.switch' }

describe('/pricing, signed out', () => {
  test('/pricing and /pricing/ answer a 302 to /plans', async () => {
    for (const p of ['/pricing', '/pricing/']) {
      const r = await app.request(p, { headers })
      expect(r.status).toBe(302)
      expect(r.headers.get('location')).toBe('/plans')
    }
  })

  test('/plans shows what is free, both prices from PRODUCTS, and the way to buy', async () => {
    const r = await app.request('/plans', { headers })
    expect(r.status).toBe(200)
    const html = await r.text()
    expect(html).toContain('<h3>Free</h3><p class="price">$0</p>')
    expect(html).toContain('<li>1 switch</li>')
    expect(dollars(PRODUCTS.year.cents)).toBe('$49')
    expect(dollars(PRODUCTS.lifetime.cents)).toBe('$149')
    expect(html).toContain(`${dollars(PRODUCTS.year.cents)}<span class="muted">/year</span>`)
    expect(html).toContain(`or ${dollars(PRODUCTS.lifetime.cents)} for life`)
    expect(html).toContain('<a class="btn" href="/signin?next=/plans">Get Keeper</a>')
  })
})
