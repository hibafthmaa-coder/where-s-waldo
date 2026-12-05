import prisma from "../lib/prisma.js";

// Start a new game session
export const startSession = async (req, res) => {
  try {
    const gameId = Number(req.body.gameId);

    if (!Number.isInteger(gameId)) {
      return res.status(400).json({ message: "Valid gameId is required" });
    }

    const game = await prisma.game.findUnique({
      where: { id: gameId, isActive: true },
      include: {
        characters: {
          select: { id: true, name: true },
        },
      },
    });

    if (!game) {
      return res.status(404).json({ message: "Game not found" });
    }

    const session = await prisma.gameSession.create({
      data: { gameId },
    });

    res.status(201).json({
      sessionId: session.id,
      gameId,
      startedAt: session.startedAt,
      characters: game.characters,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to start game" });
  }
};

// Check whether a clicked location contains a character
export const checkCharacter = async (req, res) => {
  try {
    const { sessionId, characterId, x, y } = req.body;

    if (
      typeof sessionId !== "string" ||
      !Number.isInteger(Number(characterId)) ||
      typeof x !== "number" ||
      typeof y !== "number" ||
      x < 0 || x > 1 ||
      y < 0 || y > 1
    ) {
      return res.status(400).json({ message: "Invalid selection data" });
    }

    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        foundCharacters: true,
      },
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.completedAt) {
      return res.status(400).json({ message: "Game already completed" });
    }

    const alreadyFound = session.foundCharacters.some(
      (item) => item.characterId === Number(characterId)
    );

    if (alreadyFound) {
      return res.json({
        correct: true,
        alreadyFound: true,
        message: "You already found this character!",
      });
    }

    const character = await prisma.character.findFirst({
      where: {
        id: Number(characterId),
        gameId: session.gameId,
      },
    });

    if (!character) {
      return res.status(404).json({ message: "Character not found" });
    }

    const correct =
      x >= character.xMin &&
      x <= character.xMax &&
      y >= character.yMin &&
      y <= character.yMax;

    if (!correct) {
      return res.json({
        correct: false,
        message: "Not quite! Try again.",
      });
    }

    await prisma.sessionCharacter.create({
      data: {
        sessionId,
        characterId: character.id,
      },
    });

    const foundCount = session.foundCharacters.length + 1;

    const totalCharacters = await prisma.character.count({
      where: { gameId: session.gameId },
    });

    res.json({
      correct: true,
      message: "Character found!",
      foundCount,
      totalCharacters,
      gameCompleted: foundCount === totalCharacters,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to check selection" });
  }
};

// Complete game and save score
export const completeSession = async (req, res) => {
  try {
    const { sessionId, playerName } = req.body;

    if (
      typeof sessionId !== "string" ||
      typeof playerName !== "string" ||
      !playerName.trim()
    ) {
      return res.status(400).json({
        message: "Session ID and player name are required",
      });
    }

    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        foundCharacters: true,
      },
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.completedAt) {
      return res.status(400).json({ message: "Game already completed" });
    }

    const totalCharacters = await prisma.character.count({
      where: { gameId: session.gameId },
    });

    if (
      totalCharacters === 0 ||
      session.foundCharacters.length !== totalCharacters
    ) {
      return res.status(400).json({
        message: "Find all characters before completing the game",
      });
    }

    const completedAt = new Date();
    const completionTimeMs =
      completedAt.getTime() - session.startedAt.getTime();

    const score = await prisma.$transaction(async (tx) => {
      await tx.gameSession.update({
        where: { id: sessionId },
        data: { completedAt },
      });

      return tx.score.create({
        data: {
          playerName: playerName.trim().slice(0, 30),
          completionTimeMs,
          sessionId,
        },
      });
    });

    res.status(201).json({
      message: "Game completed!",
      score,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to complete game" });
  }
};