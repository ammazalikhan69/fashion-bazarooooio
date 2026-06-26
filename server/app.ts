import express, { type Express } from "express";
import cors from "cors";
import router from "./routes/index";
import { ensureDirs, UPLOADS_DIR } from "./lib/storage";

ensureDirs();

const app: Express = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/uploads", express.static(UPLOADS_DIR));

app.use("/api", router);

export default app;
