
import pg from "pg";
import config from "./index.js";

const { Pool } = pg;

const pool = new Pool({
    connectionString: config.connectionString,

    max: 10,

    idleTimeoutMillis: 30000,

    connectionTimeoutMillis: 5000,
});

pool.on("error", (error) => {
    console.error(
        "Unexpected PostgreSQL pool error:",
        error.message
    );
});

export default pool;
