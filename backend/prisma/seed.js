import prisma from "../lib/prisma.js";

async function main() {
  const game = await prisma.game.create({
    data: {
      title: "Where's Waldo?",
      imageUrl: "/images/waldo.jpeg",
      characters: {
        create: [
          {
            name: "Waldo",
            xMin: 0.1,
            xMax: 0.2,
            yMin: 0.1,
            yMax: 0.2,
          },
          {
            name: "Wenda",
            xMin: 0.3,
            xMax: 0.4,
            yMin: 0.3,
            yMax: 0.4,
          },
          {
            name: "Wizard Whitebeard",
            xMin: 0.5,
            xMax: 0.6,
            yMin: 0.5,
            yMax: 0.6,
          },
        ],
      },
    },
  });

  console.log("Game created:", game.title);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });