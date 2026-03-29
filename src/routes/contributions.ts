import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const contributionsRouter = Router();

const createBody = z.object({
  kind: z.enum(["hope", "idea", "question"]),
  body: z.string().min(10).max(2000),
  nickname: z.string().max(64).optional(),
});

contributionsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const row = await prisma.contribution.create({
      data: {
        kind: parsed.data.kind,
        body: parsed.data.body,
        nickname: parsed.data.nickname ?? null,
      },
    });
    res.status(201).json({ contribution: row });
  } catch (e) {
    next(e);
  }
});

contributionsRouter.get("/", async (_req, res, next) => {
  try {
    const items = await prisma.contribution.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ contributions: items });
  } catch (e) {
    next(e);
  }
});
