import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const progressRouter = Router();

const progressStatuses = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "PARTIALLY_DONE",
  "DONE",
  "STALLED",
  "UNCLEAR",
] as const;

const bodySchema = z.object({
  status: z.enum(progressStatuses),
  note: z.string().min(15).max(4000),
  evidenceUrls: z.array(z.string().max(2048)).max(8).optional(),
  nickname: z.string().max(64).optional(),
});

progressRouter.post("/party-pledge/:pledgeId", async (req, res, next) => {
  try {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const pledge = await prisma.manifestoPledge.findUnique({
      where: { id: req.params.pledgeId },
    });
    if (!pledge) {
      res.status(404).json({ error: "Pledge not found" });
      return;
    }
    const row = await prisma.publicPledgeProgress.create({
      data: {
        pledgeId: pledge.id,
        status: parsed.data.status,
        note: parsed.data.note,
        evidenceUrls: parsed.data.evidenceUrls?.length
          ? parsed.data.evidenceUrls
          : undefined,
        nickname: parsed.data.nickname ?? null,
      },
    });
    res.status(201).json({ update: row });
  } catch (e) {
    next(e);
  }
});

progressRouter.post("/member-commitment/:commitmentId", async (req, res, next) => {
  try {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const commitment = await prisma.memberCommitment.findUnique({
      where: { id: req.params.commitmentId },
    });
    if (!commitment) {
      res.status(404).json({ error: "Commitment not found" });
      return;
    }
    const row = await prisma.publicMemberProgress.create({
      data: {
        commitmentId: commitment.id,
        status: parsed.data.status,
        note: parsed.data.note,
        evidenceUrls: parsed.data.evidenceUrls?.length
          ? parsed.data.evidenceUrls
          : undefined,
        nickname: parsed.data.nickname ?? null,
      },
    });
    res.status(201).json({ update: row });
  } catch (e) {
    next(e);
  }
});
