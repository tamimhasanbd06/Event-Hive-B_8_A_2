import pg from "pg";
import config from "./index";

const { Pool } = pg;

const pool = new Pool({
    connectionString: config.connectionString,
});

export default pool;
