import prisma from "../lib/prisma.js";

// Get all available games
export const getGames = async (req, res) => {
  try {
    const games = await prisma.game.findMany({
      where: { isActive: true },
      select: {
        id: true,
        title: true,
        imageUrl: true,
      },
    });

    res.json(games);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch games" });
  }
};

// Get one game and its characters
export const getGameById = async (req, res) => {
  try {
    const gameId = Number(req.params.gameId);

    if (!Number.isInteger(gameId)) {
      return res.status(400).json({ message: "Invalid game ID" });
    }

    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        characters: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!game) {
      return res.status(404).json({ message: "Game not found" });
    }

    res.json(game);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch game" });
  }
};