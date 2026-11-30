import type { PoolClient } from 'pg';
import pool from '../../config/db.js';
import type { EventInput, EventUpdate, EventRow } from './event.types.js';
const fields = ['title','description','category','date','location','total_seats','price'] as const;
export const eventRepository = {
    async create(input: EventInput, organizerId: number) {
        return (await pool.query<EventRow>(`INSERT INTO events (title,description,category,date,location,total_seats,available_seats,price,organizer_id) VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *`, [input.title,input.description,input.category,input.date,input.location,input.total_seats,input.price,organizerId])).rows[0]!;
    },
    async list(search?: string) {
        return (await pool.query<EventRow>(`SELECT * FROM events ${search === undefined ? '' : 'WHERE title ILIKE $1 OR description ILIKE $1'} ORDER BY created_at DESC,id DESC`,search === undefined ? [] : [`%${search}%`])).rows;
    },
    async detail(id: number) {
        return (await pool.query<EventRow & {organizer: {id:number;name:string;email:string}}>(`SELECT e.*, json_build_object('id',u.id,'name',u.name,'email',u.email) AS organizer FROM events e JOIN users u ON u.id=e.organizer_id WHERE e.id=$1`,[id])).rows[0];
    },
    async lock(client: PoolClient,id: number) {
        return (await client.query<EventRow>('SELECT * FROM events WHERE id=$1 FOR UPDATE',[id])).rows[0];
    },
    async sold(client: PoolClient,id: number): Promise<number> {
        const row = (await client.query<{sold:string}>("SELECT COALESCE(SUM(tickets_booked),0) AS sold FROM bookings WHERE event_id=$1 AND status='confirmed'",[id])).rows[0]!;
        return Number(row.sold);
    },
    async update(client: PoolClient,id: number,input: EventUpdate, available?: number) {
        const values: unknown[] = [];
        const sets: string[] = [];
        for (const field of fields) if (input[field] !== undefined) { values.push(input[field]); sets.push(`${field}=$${values.length}`); }
        if (available !== undefined) { values.push(available); sets.push(`available_seats=$${values.length}`); }
        values.push(id);
        return (await client.query<EventRow>(`UPDATE events SET ${sets.join(',')} WHERE id=$${values.length} RETURNING *`,values)).rows[0]!;
    },
    async remove(client: PoolClient,id: number) { await client.query('DELETE FROM events WHERE id=$1',[id]); },
    async adjustSeats(client: PoolClient,id: number,delta: number) { await client.query('UPDATE events SET available_seats=available_seats+$2 WHERE id=$1',[id,delta]); }
};
