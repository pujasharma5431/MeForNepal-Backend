import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const initiativesRouter = Router();

const reviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(15).max(2000),
  nickname: z.string().max(64).optional(),
});

initiativesRouter.get("/", async (_req, res, next) => {
  try {
    const rows = await prisma.govInitiative.findMany({
      orderBy: [{ announcedAt: "desc" }, { createdAt: "desc" }],
    });
    const withStats = await Promise.all(
      rows.map(async (i) => {
        const agg = await prisma.govInitiativeReview.aggregate({
          where: { initiativeId: i.id },
          _avg: { rating: true },
          _count: { id: true },
        });
        return {
          ...i,
          stats: {
            average:
              agg._avg.rating != null
                ? Math.round(agg._avg.rating * 10) / 10
                : null,
            count: agg._count.id,
          },
        };
      })
    );
    res.json({ initiatives: withStats });
  } catch (e) {
    next(e);
  }
});

initiativesRouter.get("/:slug/reviews", async (req, res, next) => {
  try {
    const initiative = await prisma.govInitiative.findUnique({
      where: { slug: req.params.slug },
    });
    if (!initiative) {
      res.status(404).json({ error: "Initiative not found" });
      return;
    }
    const [reviews, agg] = await Promise.all([
      prisma.govInitiativeReview.findMany({
        where: { initiativeId: initiative.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          rating: true,
          comment: true,
          nickname: true,
          createdAt: true,
        },
      }),
      prisma.govInitiativeReview.aggregate({
        where: { initiativeId: initiative.id },
        _avg: { rating: true },
        _count: { id: true },
      }),
    ]);
    res.json({
      initiative: {
        id: initiative.id,
        slug: initiative.slug,
        title: initiative.title,
        summary: initiative.summary,
        category: initiative.category,
        sourceUrl: initiative.sourceUrl,
        sourceLabel: initiative.sourceLabel,
        announcedAt: initiative.announcedAt,
      },
      summary: {
        average:
          agg._avg.rating != null
            ? Math.round(agg._avg.rating * 10) / 10
            : null,
        count: agg._count.id,
      },
      reviews,
    });
  } catch (e) {
    next(e);
  }
});

initiativesRouter.post("/:slug/reviews", async (req, res, next) => {
  try {
    const parsed = reviewBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const initiative = await prisma.govInitiative.findUnique({
      where: { slug: req.params.slug },
    });
    if (!initiative) {
      res.status(404).json({ error: "Initiative not found" });
      return;
    }
    const row = await prisma.govInitiativeReview.create({
      data: {
        initiativeId: initiative.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        nickname: parsed.data.nickname ?? null,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        nickname: true,
        createdAt: true,
      },
    });
    res.status(201).json({ review: row });
  } catch (e) {
    next(e);
  }
});
