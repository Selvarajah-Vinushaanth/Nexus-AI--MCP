import { prisma } from "@/lib/prisma";

export async function GET() {
  const sessions = await prisma.session.findMany({
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    include: { _count: { select: { messages: true } } },
  });
  return Response.json(sessions);
}

export async function POST() {
  const session = await prisma.session.create({ data: {} });
  return Response.json(session);
}
