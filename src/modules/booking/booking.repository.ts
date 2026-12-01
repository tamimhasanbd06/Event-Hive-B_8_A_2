import type { PoolClient } from 'pg';
import pool from '../../config/db.js';
import type { BookingInput, BookingRow } from './booking.types.js';
export const bookingRepository = {
    async create(client: PoolClient, input: BookingInput, userId: number, price: string) {
        return (await client.query<BookingRow>("INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price) VALUES ($1,$2,$3,$3::integer*$4::numeric) RETURNING *", [input.event_id, userId, input.tickets_booked, price])).rows[0]!;
    },
    async list(userId: number) {
        // Select the timestamp as a native pg Date, not a PostgreSQL JSON timestamp.
        // Express serializes it to the same UTC ISO string as the event endpoint.
        const result = await pool.query<{
            id: number; event_id: number; title: string; date: Date; location: string;
            tickets_booked: number; total_price: string; status: BookingRow['status']; created_at: Date;
        }>(`SELECT b.id,e.id AS event_id,e.title,e.date,e.location,b.tickets_booked,b.total_price,b.status,b.created_at
            FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.attendee_id=$1
            ORDER BY b.created_at DESC,b.id DESC`, [userId]);
        return result.rows.map(({event_id,title,date,location,...booking}) => ({
            id: booking.id,
            event: {id: event_id,title,date,location},
            tickets_booked: booking.tickets_booked,
            total_price: booking.total_price,
            status: booking.status,
            created_at: booking.created_at
        }));
    },
    async find(client: PoolClient, id: number) { return (await client.query<BookingRow>('SELECT * FROM bookings WHERE id=$1', [id])).rows[0]; },
    async lock(client: PoolClient, id: number) { return (await client.query<BookingRow>('SELECT * FROM bookings WHERE id=$1 FOR UPDATE', [id])).rows[0]; },
    async cancel(client: PoolClient, id: number) { return (await client.query<BookingRow>("UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING *", [id])).rows[0]!; }
};
