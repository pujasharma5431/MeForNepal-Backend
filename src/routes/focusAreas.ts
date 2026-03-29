import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const focusAreasRouter = Router();

focusAreasRouter.get("/", async (_req, res, next) => {
  try {
    const areas = await prisma.focusArea.findMany({
      orderBy: { sortOrder: "asc" },
    });
    res.json({ focusAreas: areas });
  } catch (e) {
    next(e);
  }
});
