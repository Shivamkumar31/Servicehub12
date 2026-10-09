const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const swaggerUI = require("swagger-ui-express");

const swaggerSpec = require("./docs/swagger");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const { NODE_ENV } = require("./config/env");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const workerRoutes = require("./routes/workerRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const adminRoutes = require("./routes/adminRoutes");
const chatRoutes = require("./routes/chatRoutes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
if (NODE_ENV !== "test") app.use(morgan("dev"));

app.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerSpec));

app.get("/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

const v1 = "/api/v1";
app.use(`${v1}/auth`, authRoutes);
app.use(`${v1}/users`, userRoutes);
app.use(`${v1}/customer`, userRoutes);
app.use(`${v1}/workers`, workerRoutes);
app.use(`${v1}/worker`, workerRoutes);
app.use(`${v1}/bookings`, bookingRoutes);
app.use(`${v1}/categories`, categoryRoutes);
app.use(`${v1}/admin`, adminRoutes);
app.use(`${v1}/chat`, chatRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
