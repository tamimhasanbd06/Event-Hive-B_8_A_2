import AppError from '../../utils/AppError.js';
import { transaction } from '../../config/transaction.repository.js';
import { eventRepository as events } from '../event/event.repository.js';
import { bookingRepository as repo } from './booking.repository.js';
import type { BookingInput } from './booking.types.js';
import type { Identity } from '../../utils/jwtHelpers.js';
export const bookingService = {
    create: (input:BookingInput,user:Identity) => transaction(async client => {
        const event = await events.lock(client,input.event_id);
        if (!event) throw new AppError(404,'Event not found');
        if (event.organizer_id === user.id) throw new AppError(403,'Cannot book your own event');
        if (event.date.getTime() <= Date.now()) throw new AppError(400,'Event already passed');
        if (event.available_seats < input.tickets_booked) throw new AppError(400,'Insufficient available seats for this event');
        const cents = BigInt(event.price.replace('.', '')) * BigInt(input.tickets_booked);
        if (cents > 99999999999999999999n) throw new AppError(400,'Booking total exceeds supported amount');
        await events.adjustSeats(client,event.id,-input.tickets_booked);
        return repo.create(client,input,user.id,event.price);
    }),
    list: (user:Identity) => repo.list(user.id),
    async getById(id: number, user: Identity) {
        const booking = await repo.findById(id);
        if (!booking) throw new AppError(404, 'Booking not found');
        if (booking.attendee_id !== user.id) throw new AppError(403, 'Forbidden');
        return booking;
    },
    cancel: (id:number,user:Identity) => transaction(async client => {
        const initial = await repo.find(client,id);
        if (!initial) throw new AppError(404,'Booking not found');
        if (initial.attendee_id !== user.id) throw new AppError(403,'Forbidden');
        // All writers lock the event first, then the booking (if needed).
        const event = await events.lock(client,initial.event_id);
        const booking = await repo.lock(client,id);
        if (!event || !booking) throw new AppError(404,'Booking not found');
        if (booking.attendee_id !== user.id) throw new AppError(403,'Forbidden');
        if (booking.status === 'cancelled') throw new AppError(409,'Booking already cancelled');
        if (event.date.getTime() <= Date.now()) throw new AppError(400,'Event already passed');
        const result = await repo.cancel(client,id);
        await events.adjustSeats(client,event.id,booking.tickets_booked);
        return result;
    })
};
