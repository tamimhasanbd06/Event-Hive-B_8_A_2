import { pathToFileURL } from "node:url";
import app from "./app.js";
import config from "./config/index.js";
import pool from "./config/db.js";
import { initDatabase } from "./config/initDb.js";

const startServer = async (): Promise<void> => {
    try {
        await initDatabase();

        const server = app.listen(config.port, () => {
            console.log(
                `EventHive server running on port ${config.port}`
            );

            console.log(
                `Environment: ${config.nodeEnv}`
            );
        });

        server.on("error", (error) => {
            console.error("Server error:", error.message);
            process.exit(1);
        });

        let isShuttingDown = false;

        const shutdown = (signal: string): void => {
            if (isShuttingDown) return;

            isShuttingDown = true;

            console.log(`${signal} received. Shutting down...`);

            const timeout = setTimeout(() => {
                console.error("Graceful shutdown timed out.");
                process.exit(1);
            }, 10000);

            timeout.unref();

            server.close(async () => {
                try {
                    await pool.end();

                    console.log("Database connections closed.");
                    clearTimeout(timeout);

                    process.exit(0);
                } catch (error) {
                    console.error("Shutdown failed:", error);
                    process.exit(1);
                }
            });
        };

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error("Server startup failed:", error);

        await pool.end().catch(() => undefined);

        process.exit(1);
    }
};

// Vercel imports the default Express handler; only a direct local invocation listens.
export default app;

const entry = process.argv[1];
if (process.env.VERCEL !== "1" && entry && pathToFileURL(entry).href === import.meta.url) {
    void startServer();
}
