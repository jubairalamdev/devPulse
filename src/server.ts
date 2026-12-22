import app from "./app.js";
import { config } from "./config/config.js";
import { initDB } from "./db/index.js";

const main = async (): Promise<void> => {
  await initDB();
  app.listen(config.port, () => {
    console.log(`DevPulse API is listening on port ${config.port}`);
  });
};

main().catch((error) => {
  console.error("Failed to start the server:", error);
  process.exit(1);
});

export default app;
