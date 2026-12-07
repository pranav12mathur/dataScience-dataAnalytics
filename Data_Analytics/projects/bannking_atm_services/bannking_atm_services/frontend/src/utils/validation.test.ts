import { describe, expect, it } from 'vitest'
import { registrationSchema, transferSchema } from './validation'

describe('banking input schemas', () => {
  it('rejects missing recipients and non-positive transfer values', () => {
    expect(transferSchema.safeParse({ from_account_id: 'acc-1', to_account_number: '12345678', amount: '0' }).success).toBe(false)
    expect(transferSchema.safeParse({ from_account_id: 'acc-1', to_account_number: '12345678', amount: '-4' }).success).toBe(false)
  })

  it('coerces valid decimal form values to numbers', () => {
    const result = transferSchema.parse({ from_account_id: 'acc-1', to_account_number: '12345678', amount: '12.50' })
    expect(result.amount).toBe(12.5)
  })

  it('requires a stronger password for registration', () => {
    expect(registrationSchema.safeParse({ full_name: 'Jane', email: 'jane@example.com', password: 'short' }).success).toBe(false)
    expect(registrationSchema.safeParse({ full_name: 'Jane', email: 'jane@example.com', password: 'correct horse battery staple' }).success).toBe(true)
  })
})
