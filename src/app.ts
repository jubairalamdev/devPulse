import express, { type Application } from "express";
import cors from "cors";
import { config } from "./config/config.js";
import { logger } from "./middleware/logger.js";
import { globalErrorHandler, notFoundHandler } from "./middleware/globalErrorHandler.js";
import { authRoute } from "./modules/auth/auth.route.js";
import { issueRoute } from "./modules/issue/issue.route.js";

const app: Application = express();

const allowedOrigins =
  config.cors_origin === "*"
    ? "*"
    : config.cors_origin.split(",").map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: allowedOrigins !== "*",
  })
);

app.use(express.json());
app.use(logger);

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DevPulse API is running",
    data: {
      name: "DevPulse",
      description: "Internal Tech Issue & Feature Tracker",
      version: "1.0.0",
    },
  });
});

app.use("/api/auth", authRoute);
app.use("/api/issues", issueRoute);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
