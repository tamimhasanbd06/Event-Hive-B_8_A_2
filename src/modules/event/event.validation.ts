import { z } from 'zod';
const text = (max: number) => z.string().trim().min(1).max(max);
export const createEventSchema = z.object({
    title: text(255), description: z.string().trim().min(1), category: text(100),
    date: z.iso.datetime({offset: true}), location: z.string().trim().min(1),
    total_seats: z.number().int().positive().max(2147483647),
    price: z.number().finite().nonnegative().max(9999999999.99).refine(v => /^\d+(\.\d{1,2})?$/.test(String(v)), 'Price must have at most two decimal places')
}).strict();
export const updateEventSchema = createEventSchema.partial().refine(v => Object.keys(v).length > 0, 'At least one field is required');
