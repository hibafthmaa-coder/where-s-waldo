import prisma from "../lib/prisma.js";

async function main() {
  const characters = await prisma.character.findMany({
    where: { gameId: 1 },
    orderBy: { id: "asc" },
  });

  const targets = [
    {
      name: "Striped Character 1",
      xMin: 0.31,
      xMax: 0.36,
      yMin: 0.74,
      yMax: 0.99,
    },
    {
      name: "Striped Character 2",
      xMin: 0.45,
      xMax: 0.50,
      yMin: 0.72,
      yMax: 0.99,
    },
    {
      name: "Striped Character 3",
      xMin: 0.75,
      xMax: 0.82,
      yMin: 0.72,
      yMax: 0.99,
    },
  ];

  for (let i = 0; i < characters.length && i < targets.length; i++) {
    await prisma.character.update({
      where: { id: characters[i].id },
      data: targets[i],
    });
  }

  console.log("Character coordinates updated!");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });