import eventRouter from './modules/event/event.routes.js';
import bookingRouter from './modules/booking/booking.routes.js';


import express from "express";
import cors from "cors";

import config from "./config/index.js";

import authRouter from "./modules/auth/auth.routes.js";

import notFoundMiddleware from "./middleware/notFound.middleware.js";

import errorMiddleware from "./middleware/error.middleware.js";

const app = express();

app.disable("x-powered-by");

app.use(
    cors({
        origin: config.corsOrigin,
    })
);

app.use(express.json({
    limit: "100kb",
}));

app.use(express.urlencoded({
    extended: true,
    limit: "100kb",
}));

// Server health check
app.get("/", (_req, res) => {
    res.status(200).json({
        message: "EventHive API is running",
    });
});

// Authentication Routes
app.use("/api/v1/auth", authRouter);

// Event and booking routes
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/bookings', bookingRouter);

// Not Found Handler
app.use(notFoundMiddleware);

// Global Error Handler
app.use(errorMiddleware);

export default app;
