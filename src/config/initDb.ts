import { dbRepository } from "./db.repository.js";
export const initDatabase = async (): Promise<void> => {
    const connection = await dbRepository.checkConnection();
    if (!connection) throw new Error('Database connection verification failed');
    console.log('PostgreSQL connection successful.');
    console.log('Connected database:', connection.database_name);
    console.log('Database time:', connection.database_time);
    const tables = await dbRepository.getRequiredTables();
    for (const table of ['users', 'events', 'bookings']) {
        if (!tables.includes(table)) throw new Error(`Missing database table: ${table}`);
        console.log(`[PASS] ${table}`);
    }
    console.log('Database initialization successful.');
};
