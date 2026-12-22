import app from "./app";
import { config } from "./config/config";
import { initDB } from "./db";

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
