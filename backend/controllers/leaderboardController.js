import prisma from "../lib/prisma.js";

export const getLeaderboard = async (req, res) => {
  try {
    const gameId = Number(req.params.gameId);

    if (!Number.isInteger(gameId)) {
      return res.status(400).json({ message: "Invalid game ID" });
    }

    const scores = await prisma.score.findMany({
      where: {
        session: { gameId },
      },
      orderBy: {
        completionTimeMs: "asc",
      },
      take: 10,
      select: {
        playerName: true,
        completionTimeMs: true,
        createdAt: true,
      },
    });

    res.json(scores);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch leaderboard" });
  }
};