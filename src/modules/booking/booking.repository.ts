import type { PoolClient } from 'pg';
import pool from '../../config/db.js';
import type { BookingDetail, BookingInput, BookingRow } from './booking.types.js';
export const bookingRepository = {
    async create(client: PoolClient, input: BookingInput, userId: number, price: string) {
        return (await client.query<BookingRow>("INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price) VALUES ($1,$2,$3,$3::integer*$4::numeric) RETURNING *", [input.event_id, userId, input.tickets_booked, price])).rows[0]!;
    },
    async list(userId: number) {
        return (await pool.query(`SELECT b.id,json_build_object('id',e.id,'title',e.title,'date',e.date,'location',e.location) AS event,b.tickets_booked,b.total_price,b.status,b.created_at FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.attendee_id=$1 ORDER BY b.created_at DESC,b.id DESC`, [userId])).rows;
    },
    async findById(id: number): Promise<BookingDetail | undefined> {
        return (await pool.query<BookingDetail>(
            `SELECT b.id,b.attendee_id,json_build_object('id',e.id,'title',e.title,'date',e.date,'location',e.location) AS event,b.tickets_booked,b.total_price,b.status,b.created_at FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=$1`,
            [id]
        )).rows[0];
    },
    async find(client: PoolClient, id: number) { return (await client.query<BookingRow>('SELECT * FROM bookings WHERE id=$1', [id])).rows[0]; },
    async lock(client: PoolClient, id: number) { return (await client.query<BookingRow>('SELECT * FROM bookings WHERE id=$1 FOR UPDATE', [id])).rows[0]; },
    async cancel(client: PoolClient, id: number) { return (await client.query<BookingRow>("UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING *", [id])).rows[0]!; }
};
