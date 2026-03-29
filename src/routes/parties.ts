import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const partiesRouter = Router();

const reviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(15).max(2000),
  nickname: z.string().max(64).optional(),
});

partiesRouter.get("/", async (_req, res, next) => {
  try {
    const parties = await prisma.party.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { pledges: true, members: true } },
      },
    });
    res.json({ parties });
  } catch (e) {
    next(e);
  }
});

partiesRouter.get("/:slug/reviews", async (req, res, next) => {
  try {
    const party = await prisma.party.findUnique({
      where: { slug: req.params.slug },
    });
    if (!party) {
      res.status(404).json({ error: "Party not found" });
      return;
    }
    const [reviews, agg] = await Promise.all([
      prisma.partyReview.findMany({
        where: { partyId: party.id },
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
      prisma.partyReview.aggregate({
        where: { partyId: party.id },
        _avg: { rating: true },
        _count: { id: true },
      }),
    ]);
    res.json({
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

partiesRouter.post("/:slug/reviews", async (req, res, next) => {
  try {
    const parsed = reviewBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const party = await prisma.party.findUnique({
      where: { slug: req.params.slug },
    });
    if (!party) {
      res.status(404).json({ error: "Party not found" });
      return;
    }
    const row = await prisma.partyReview.create({
      data: {
        partyId: party.id,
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

partiesRouter.get("/:slug", async (req, res, next) => {
  try {
    const party = await prisma.party.findUnique({
      where: { slug: req.params.slug },
      include: {
        pledges: {
          orderBy: [{ focusArea: { sortOrder: "asc" } }, { title: "asc" }],
          include: {
            focusArea: true,
            publicUpdates: { orderBy: { createdAt: "desc" }, take: 8 },
          },
        },
      },
    });
    if (!party) {
      res.status(404).json({ error: "Party not found" });
      return;
    }
    res.json({ party });
  } catch (e) {
    next(e);
  }
});
