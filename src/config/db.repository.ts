import pool from "./db.js";
export const dbRepository = {
    async checkConnection() {
        return (await pool.query<{database_name: string; database_time: Date}>(
            'SELECT current_database() AS database_name, CURRENT_TIMESTAMP AS database_time'
        )).rows[0];
    },
    async getRequiredTables() {
        return (await pool.query<{table_name: string}>(
            'SELECT table_name FROM information_schema.tables WHERE table_schema = $1 AND table_type = $2 AND table_name = ANY($3::text[])',
            ['public', 'BASE TABLE', ['users', 'events', 'bookings']]
        )).rows.map(row => row.table_name);
    }
};
