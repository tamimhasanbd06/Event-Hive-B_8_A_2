import AppError from '../../utils/AppError.js';
import { transaction } from '../../config/transaction.repository.js';
import type { Identity } from '../../utils/jwtHelpers.js';
import { eventRepository as repo } from './event.repository.js';
import type { EventInput, EventRow } from './event.types.js';
import { parseBody } from '../../middleware/validate.middleware.js';
import { updateEventSchema } from './event.validation.js';
function owner(event: EventRow | undefined,user: Identity): EventRow {
    if (!event) throw new AppError(404,'Event not found');
    if (user.role !== 'organizer' || event.organizer_id !== user.id) throw new AppError(403,'Forbidden');
    return event;
}
export const eventService = {
    create: (input: EventInput,user: Identity) => repo.create(input,user.id),
    list: (search?: string) => repo.list(search),
    async detail(id: number) { const event = await repo.detail(id); if (!event) throw new AppError(404,'Event not found'); return event; },
    update: (id: number,body: unknown,user: Identity) => transaction(async client => {
        owner(await repo.lock(client,id),user);
        const input = parseBody(updateEventSchema,body);
        let available: number | undefined;
        if (input.total_seats !== undefined) {
            available = input.total_seats - await repo.sold(client,id);
            if (available < 0) throw new AppError(400,'Total seats cannot be lower than confirmed tickets');
        }
        return repo.update(client,id,input,available);
    }),
    remove: (id: number,user: Identity) => transaction(async client => {
        owner(await repo.lock(client,id),user);
        if (await repo.sold(client,id) > 0) throw new AppError(400,'Event has confirmed bookings');
        await repo.remove(client,id); return null;
    })
};
