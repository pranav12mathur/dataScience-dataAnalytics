import { z } from 'zod'

export const transferSchema = z.object({
  from_account_id: z.string().min(1, 'Choose a source account'),
  to_account_number: z.string().min(8, 'Enter a valid account number'),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  description: z.string().max(255).optional(),
})

export const registrationSchema = z.object({
  full_name: z.string().min(2),
  email: z.email(),
  password: z.string().min(12).max(128),
})
