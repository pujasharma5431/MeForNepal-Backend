import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const glossaryRouter = Router();

glossaryRouter.get("/", async (_req, res, next) => {
  try {
    const terms = await prisma.glossaryTerm.findMany({
      orderBy: { titleEn: "asc" },
      include: { focusArea: true },
    });
    res.json({ terms });
  } catch (e) {
    next(e);
  }
});

glossaryRouter.get("/:slug", async (req, res, next) => {
  try {
    const term = await prisma.glossaryTerm.findUnique({
      where: { slug: req.params.slug },
      include: { focusArea: true },
    });
    if (!term) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({ term });
  } catch (e) {
    next(e);
  }
});
