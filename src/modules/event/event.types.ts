import type { z } from 'zod';
import type { createEventSchema, updateEventSchema } from './event.validation.js';
export type EventInput = z.infer<typeof createEventSchema>;
export type EventUpdate = z.infer<typeof updateEventSchema>;
export type EventRow = Omit<EventInput, 'date'|'price'> & {
    id: number; date: Date; price: string; available_seats: number; organizer_id: number; created_at: Date; updated_at: Date;
};
