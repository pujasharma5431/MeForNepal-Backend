import express from "express";
import cors from "cors";
import { glossaryRouter } from "./routes/glossary.js";
import { contributionsRouter } from "./routes/contributions.js";
import { focusAreasRouter } from "./routes/focusAreas.js";
import { partiesRouter } from "./routes/parties.js";
import { membersRouter } from "./routes/members.js";
import { progressRouter } from "./routes/progress.js";
import { initiativesRouter } from "./routes/initiatives.js";

export function createApp() {
  const app = express();
  const origin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

  app.use(
    cors({
      origin,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    })
  );
  app.use(express.json({ limit: "256kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "mefornepal-api" });
  });

  app.use("/api/glossary", glossaryRouter);
  app.use("/api/contributions", contributionsRouter);
  app.use("/api/focus-areas", focusAreasRouter);
  app.use("/api/parties", partiesRouter);
  app.use("/api/members", membersRouter);
  app.use("/api/progress", progressRouter);
  app.use("/api/initiatives", initiativesRouter);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error(err);
      res.status(500).json({ error: "Internal server error" });
    }
  );

  return app;
}
