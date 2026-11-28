
import app from "./app";
import config from "./config";
import pool from "./config/db";
import { initDatabase } from "./config/initDb";

const startServer = async () => {
    try {
        // Test Database Connection
        const time = await pool.query("SELECT NOW()");

        initDatabase()
        
        console.log(
            "Database connected successfully:",
            time.rows[0].now
        );

        // Start Express Server
        const server = app.listen(config.port, () => {
            console.log(
                `Server listening on PORT: ${config.port}`
            );
        });

        server.on("error", (error) => {
            console.error("Server startup failed:", error);
            process.exit(1);
        });

    } catch (error) {
        console.error("Database connection failed:", error);
    
    }
};

startServer();
