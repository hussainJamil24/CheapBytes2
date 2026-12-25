import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const customerRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(80),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^(?:\+?357)?\s?(?:9[4-9]|2[2-6])\d{6}$/.test(v.replace(/\s+/g, '')),
      'Enter a valid Cyprus phone number (e.g. +357 99 123456).',
    ),
  city: z.enum(['Nicosia', 'Limassol', 'Larnaca', 'Paphos']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/\d/, 'Include at least one number.'),
});

export const merchantRegisterSchema = z.object({
  ownerName: z.string().trim().min(2, 'Owner name is required.').max(80),
  businessName: z.string().trim().min(2, 'Business name is required.').max(120),
  branchName: z.string().trim().min(2, 'Branch name is required.').max(80),
  email: z.string().trim().email('Enter a valid business email.'),
  phone: z.string().trim().min(8, 'Phone number is required.'),
  vatNumber: z
    .string()
    .trim()
    .regex(/^CY\d{8}[A-Z]$/i, 'Use Cyprus VAT format (e.g. CY10293848L).'),
  city: z.enum(['Nicosia', 'Limassol', 'Larnaca', 'Paphos']),
  address: z.string().trim().min(5, 'Street address is required.').max(200),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const foodBagFormSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
    description: z.string().trim().min(10, 'Add a short description (10+ chars).').max(800),
    bagKind: z.enum(['mystery_bag', 'individual']),
    retailPriceEur: z.number().positive('Retail price must be above €0.').max(500),
    salePriceEur: z.number().positive('Sale price must be above €0.').max(500),
    stockQty: z.number().int().min(0).max(500),
    pickupWindowStart: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format (e.g. 19:30).'),
    pickupWindowEnd: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format (e.g. 21:00).'),
    shelfCode: z.string().trim().min(1).max(20),
    foodWeightKg: z.number().positive().max(50),
  })
  .refine((d) => d.salePriceEur < d.retailPriceEur, {
    message: 'Sale price must be lower than regular retail price.',
    path: ['salePriceEur'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
  freshnessTag: z.string().optional(),
  valueTag: z.string().optional(),
});

export const discountFormSchema = z.object({
  title: z.string().trim().min(3, 'Title is required.').max(100),
  code: z.string().trim().max(24).optional(),
  discountType: z.enum(['percentage', 'fixed_eur', 'policy_floor']),
  value: z.number().positive('Value must be greater than 0.').max(95),
  minOrderEur: z.number().min(0).max(200),
});
