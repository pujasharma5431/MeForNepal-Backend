import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const membersRouter = Router();

const reviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(15).max(2000),
  nickname: z.string().max(64).optional(),
});

membersRouter.get("/", async (_req, res, next) => {
  try {
    const members = await prisma.legislator.findMany({
      orderBy: { name: "asc" },
      include: {
        party: {
          select: {
            slug: true,
            name: true,
            nameNe: true,
            shortName: true,
            tagline: true,
            symbolEmoji: true,
            accentHex: true,
          },
        },
        _count: { select: { commitments: true } },
      },
    });
    res.json({ members });
  } catch (e) {
    next(e);
  }
});

membersRouter.get("/:slug/reviews", async (req, res, next) => {
  try {
    const member = await prisma.legislator.findUnique({
      where: { slug: req.params.slug },
    });
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    const [reviews, agg] = await Promise.all([
      prisma.legislatorReview.findMany({
        where: { legislatorId: member.id },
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
      prisma.legislatorReview.aggregate({
        where: { legislatorId: member.id },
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

membersRouter.post("/:slug/reviews", async (req, res, next) => {
  try {
    const parsed = reviewBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const member = await prisma.legislator.findUnique({
      where: { slug: req.params.slug },
    });
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    const row = await prisma.legislatorReview.create({
      data: {
        legislatorId: member.id,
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

membersRouter.get("/:slug", async (req, res, next) => {
  try {
    const member = await prisma.legislator.findUnique({
      where: { slug: req.params.slug },
      include: {
        party: true,
        commitments: {
          orderBy: [{ focusArea: { sortOrder: "asc" } }, { title: "asc" }],
          include: {
            focusArea: true,
            publicUpdates: { orderBy: { createdAt: "desc" }, take: 8 },
          },
        },
      },
    });
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    res.json({ member });
  } catch (e) {
    next(e);
  }
});
