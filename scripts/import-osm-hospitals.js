const { PrismaClient } = require("@prisma/client");
const { fetchOsmHospitals, importOsmHospitals } = require("../lib/osmHospitalImporter");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured before importing hospital listings.");
  }

  const prisma = new PrismaClient();
  try {
    const elements = await fetchOsmHospitals();
    const importedCount = await importOsmHospitals(prisma, elements);
    console.log(`Imported ${importedCount} named hospital listings from OpenStreetMap.`);
    console.log("OpenStreetMap data is community-maintained and is not an official government verification.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("OpenStreetMap hospital import failed:", error);
  process.exitCode = 1;
});
