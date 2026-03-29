import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const focusAreas = [
  { slug: "governance", labelEn: "Governance & rights", labelNe: "शासन र अधिकार", sortOrder: 0 },
  { slug: "economy", labelEn: "Economy & jobs", labelNe: "अर्थतन्त्र र रोजगार", sortOrder: 1 },
  { slug: "education", labelEn: "Education", labelNe: "शिक्षा", sortOrder: 2 },
  { slug: "health", labelEn: "Health", labelNe: "स्वास्थ्य", sortOrder: 3 },
  { slug: "climate", labelEn: "Climate & cities", labelNe: "वातावरण र सहर", sortOrder: 4 },
];

const parties = [
  {
    slug: "sample-mountain-front",
    name: "Mountain Front (sample party)",
    nameNe: "पहाड मोर्चा (नमूना)",
    shortName: "MF-sample",
    tagline: "Stability first, then speed—sample line for UI demos.",
    symbolEmoji: "🏔️",
    accentHex: "#b91c1c",
  },
  {
    slug: "sample-river-alliance",
    name: "River Alliance (sample party)",
    nameNe: "नदी गठबन्धन (नमूना)",
    shortName: "RA-sample",
    tagline: "Open data, cleaner cities—sample line for UI demos.",
    symbolEmoji: "🌊",
    accentHex: "#1d4ed8",
  },
];

const glossary = [
  {
    slug: "two-thirds-majority",
    titleEn: "Two-thirds majority",
    titleNe: "दुई तिहाई बहुमत",
    summary:
      "A vote threshold where at least two out of every three members present must agree. In Nepal’s constitution, some decisions—like amending certain articles—need this supermajority, not a simple 50%+1.",
    example:
      "If 90 members vote, at least 60 must vote yes for a two-thirds majority (assuming all vote).",
    laymanSummary:
      "Think of your class trip: if the rule is “two-thirds yes,” then out of every 3 friends, 2 must agree—not just half+one.",
    funnyExample:
      "Pizza for 9 people: 6 must say yes. If only 5 say yes, the “constitutional pizza amendment” fails. Sad, but democratic.",
    focusSlug: "governance",
  },
  {
    slug: "parliament-bicameral",
    titleEn: "Federal Parliament (two houses)",
    titleNe: "संघीय संसद (दुई सदन)",
    summary:
      "Nepal’s federal legislature has two chambers: the House of Representatives (lower house) and the National Assembly (upper house). Bills often pass through readings in one or both houses depending on the type of law.",
    example:
      "Money-related bills typically start in the lower house; some roles differ between houses.",
    laymanSummary:
      "Two rooms, one building: one house is more “people headcount,” the other adds provinces and balance—like group project + teacher review.",
    funnyExample:
      "Lower house picks the playlist; upper house checks if it blows the speaker. Both need to agree before it becomes law.",
    focusSlug: "governance",
  },
  {
    slug: "ordinance",
    titleEn: "Ordinance",
    titleNe: "अध्यादेश",
    summary:
      "A temporary law issued by the President on the Council of Ministers’ recommendation when Parliament is not in session. It must be approved by Parliament later or it expires.",
    example:
      "Used in gaps between sessions—useful to know it is not the same as a full act passed by MPs.",
    laymanSummary:
      "Parliament is on break but something urgent needs a rule—ordinance is a sticky-note law until MPs return to make it official.",
    funnyExample:
      "Like your parents saying “no parties while we’re gone”—valid for the weekend, but grandma (Parliament) must sign off later.",
    focusSlug: "governance",
  },
];

async function main() {
  for (const a of focusAreas) {
    await prisma.focusArea.upsert({
      where: { slug: a.slug },
      create: a,
      update: { labelEn: a.labelEn, labelNe: a.labelNe, sortOrder: a.sortOrder },
    });
  }

  const areaBySlug = Object.fromEntries(
    (await prisma.focusArea.findMany()).map((x) => [x.slug, x.id])
  );

  for (const p of parties) {
    await prisma.party.upsert({
      where: { slug: p.slug },
      create: p,
      update: {
        name: p.name,
        nameNe: p.nameNe,
        shortName: p.shortName,
        tagline: p.tagline,
        symbolEmoji: p.symbolEmoji,
        accentHex: p.accentHex,
      },
    });
  }

  const mountain = await prisma.party.findUniqueOrThrow({
    where: { slug: "sample-mountain-front" },
  });
  const river = await prisma.party.findUniqueOrThrow({
    where: { slug: "sample-river-alliance" },
  });

  for (const t of glossary) {
    const { focusSlug, ...rest } = t;
    const focusAreaId = focusSlug ? areaBySlug[focusSlug] : undefined;
    await prisma.glossaryTerm.upsert({
      where: { slug: t.slug },
      create: { ...rest, focusAreaId },
      update: {
        titleEn: rest.titleEn,
        titleNe: rest.titleNe,
        summary: rest.summary,
        example: rest.example,
        laymanSummary: rest.laymanSummary,
        funnyExample: rest.funnyExample,
        focusAreaId,
      },
    });
  }

  const pledges = [
    {
      partyId: mountain.id,
      focusAreaId: areaBySlug.education,
      title: "One youth skill voucher per district",
      summary:
        "Promised budgeted vouchers for short vocational courses in every district within two years.",
      manifestoQuote:
        "We will ensure every district has accessible skill training seats backed by federal vouchers.",
      electionYear: 2022,
      sourceUrl: null as string | null,
    },
    {
      partyId: mountain.id,
      focusAreaId: areaBySlug.health,
      title: "24/7 emergency first response hubs",
      summary:
        "Pilot stabilisation hubs on major highways before expanding to provincial hospitals.",
      manifestoQuote: "Highway corridors will not wait for daylight for emergency care.",
      electionYear: 2022,
      sourceUrl: null,
    },
    {
      partyId: river.id,
      focusAreaId: areaBySlug.economy,
      title: "Youth co-op seed fund",
      summary:
        "Credit line for registered youth cooperatives in agriculture and tech services.",
      manifestoQuote: "We will capitalise a revolving fund for youth-led cooperatives.",
      electionYear: 2022,
      sourceUrl: null,
    },
    {
      partyId: river.id,
      focusAreaId: areaBySlug.climate,
      title: "City air monitoring in 10 municipalities",
      summary: "Open data air sensors with annual public dashboards.",
      manifestoQuote: "Clean air targets with transparent municipal dashboards.",
      electionYear: 2022,
      sourceUrl: null,
    },
  ];

  for (const pl of pledges) {
    const existing = await prisma.manifestoPledge.findFirst({
      where: { partyId: pl.partyId, title: pl.title },
    });
    if (existing) {
      await prisma.manifestoPledge.update({
        where: { id: existing.id },
        data: pl,
      });
    } else {
      await prisma.manifestoPledge.create({ data: pl });
    }
  }

  const m1 = await prisma.legislator.upsert({
    where: { slug: "sample-mp-bhattarai" },
    create: {
      slug: "sample-mp-bhattarai",
      name: "Sample MP — A. Bhattarai (fictional)",
      district: "Sample District 3",
      role: "MP",
      roleTitle: "Member of Parliament · House of Representatives (sample)",
      partyId: mountain.id,
    },
    update: {
      name: "Sample MP — A. Bhattarai (fictional)",
      district: "Sample District 3",
      roleTitle: "Member of Parliament · House of Representatives (sample)",
      partyId: mountain.id,
    },
  });

  const m2 = await prisma.legislator.upsert({
    where: { slug: "sample-mp-gurung" },
    create: {
      slug: "sample-mp-gurung",
      name: "Sample MP — K. Gurung (fictional)",
      district: "Sample District 7",
      role: "MP",
      roleTitle: "MP · Development committee lead (sample)",
      partyId: river.id,
    },
    update: {
      name: "Sample MP — K. Gurung (fictional)",
      district: "Sample District 7",
      roleTitle: "MP · Development committee lead (sample)",
      partyId: river.id,
    },
  });

  const commitments = [
    {
      legislatorId: m1.id,
      focusAreaId: areaBySlug.education,
      title: "Library wifi in all ward schools",
      summary: "Campaign pledge to push federal matching for school connectivity.",
      sourceNote: "Town hall, 2022 (sample)",
      electionYear: 2022,
    },
    {
      legislatorId: m1.id,
      focusAreaId: areaBySlug.governance,
      title: "Public procurement scorecards",
      summary: "Publish simple scorecards for large local contracts quarterly.",
      sourceNote: "Interview quote (sample)",
      electionYear: 2023,
    },
    {
      legislatorId: m2.id,
      focusAreaId: areaBySlug.health,
      title: "Mental health desk in PHC",
      summary: "Staff one counsellor day per week at the constituency PHC.",
      sourceNote: "Manifesto addendum (sample)",
      electionYear: 2022,
    },
    {
      legislatorId: m2.id,
      focusAreaId: areaBySlug.economy,
      title: "Market yard cold storage",
      summary: "Advocate for one cold storage unit at the main vegetable collection point.",
      sourceNote: "Constituency letter (sample)",
      electionYear: 2023,
    },
  ];

  for (const c of commitments) {
    const existing = await prisma.memberCommitment.findFirst({
      where: { legislatorId: c.legislatorId, title: c.title },
    });
    if (existing) {
      await prisma.memberCommitment.update({
        where: { id: existing.id },
        data: c,
      });
    } else {
      await prisma.memberCommitment.create({ data: c });
    }
  }

  const firstPledge = await prisma.manifestoPledge.findFirst({
    where: { partyId: mountain.id },
    orderBy: { title: "asc" },
  });
  if (firstPledge) {
    const count = await prisma.publicPledgeProgress.count({
      where: { pledgeId: firstPledge.id },
    });
    if (count === 0) {
      await prisma.publicPledgeProgress.create({
        data: {
          pledgeId: firstPledge.id,
          status: "IN_PROGRESS",
          note:
            "Sample public update: two districts reportedly ran pilots; national voucher rules still unclear. Replace this with verified sources you trust.",
          evidenceUrls: [],
          nickname: "demo-citizen",
        },
      });
    }
  }

  const initiativeSeeds = [
    {
      slug: "sample-digital-nepal-framework",
      title: "Digital service delivery push (sample)",
      summary:
        "Illustrative row for tracking a government tech or process rollout. Replace with a real programme and paste the primary article URL from a trusted outlet.",
      category: "technology",
      sourceUrl: "https://www.onlinekhabar.com/",
      sourceLabel: "Online Khabar (homepage — replace with exact article)",
      announcedAt: new Date("2024-06-01"),
    },
    {
      slug: "sample-policy-100-day-list",
      title: "100-day / 100-action style checklist (sample)",
      summary:
        "Use this pattern for cabinet bulletins or policy packages reported in the press. Always link the original story, not screenshots.",
      category: "policy",
      sourceUrl: "https://setopati.com/",
      sourceLabel: "Setopati (homepage — replace with exact article)",
      announcedAt: new Date("2025-01-15"),
    },
    {
      slug: "sample-infra-smart-transport",
      title: "Smart transport / CCTV in public buses (sample)",
      summary:
        "Example bucket for infrastructure + safety tech. Community ratings here are opinions—cite news or official circulars when you log progress.",
      category: "infrastructure",
      sourceUrl: "https://www.onlinekhabar.com/",
      sourceLabel: "Online Khabar",
      announcedAt: new Date("2025-03-01"),
    },
  ];

  for (const ini of initiativeSeeds) {
    await prisma.govInitiative.upsert({
      where: { slug: ini.slug },
      create: ini,
      update: {
        title: ini.title,
        summary: ini.summary,
        category: ini.category,
        sourceUrl: ini.sourceUrl,
        sourceLabel: ini.sourceLabel,
        announcedAt: ini.announcedAt,
      },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
