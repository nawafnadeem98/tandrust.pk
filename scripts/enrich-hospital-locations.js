const { PrismaClient } = require("@prisma/client");
const {
  getReverseGeocodeCacheKey,
  mapPunjabReverseGeocodeResult,
} = require("../lib/hospitalGeocoding");

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
const MIN_REQUEST_INTERVAL_MS = 1_100;

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function reverseGeocode(latitude, longitude) {
  const url = new URL(NOMINATIM_ENDPOINT);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("zoom", "10");
  url.searchParams.set("addressdetails", "1");

  const response = await fetch(url, {
    headers: {
      "Accept": "application/json",
      "Accept-Language": "en",
      "User-Agent": "Tandrust.pk hospital directory enrichment (https://tandrust.pk)",
    },
  });
  if (!response.ok) throw new Error(`Nominatim returned HTTP ${response.status}`);
  return response.json();
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured before enriching hospital locations.");
  }

  const prisma = new PrismaClient();
  try {
    const records = await prisma.facility.findMany({
      where: {
        dataSource: "OPENSTREETMAP",
        isDirectoryActive: true,
        city: "",
        locationEnrichedAt: null,
        latitude: { not: null },
        longitude: { not: null },
      },
      select: { id: true, name: true, latitude: true, longitude: true, address: true },
      orderBy: { sourceRecordId: "asc" },
    });

    const cache = new Map();
    const failures = [];
    let updated = 0;
    let skipped = 0;
    let lastRequestAt = 0;

    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      const cacheKey = getReverseGeocodeCacheKey(record.latitude, record.longitude);
      let location = cache.get(cacheKey);

      if (location === undefined) {
        const delay = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt));
        if (delay) await wait(delay);
        lastRequestAt = Date.now();
        try {
          location = mapPunjabReverseGeocodeResult(await reverseGeocode(record.latitude, record.longitude));
          cache.set(cacheKey, location || null);
        } catch (error) {
          failures.push({ name: record.name, message: error.message });
          console.error(`Could not resolve location for ${record.name}: ${error.message}`);
          continue;
        }
      }

      if (!location) skipped += 1;

      const locationData = {
        locationEnrichedAt: new Date(),
        ...(location?.city ? { city: location.city } : {}),
        ...(location?.district ? { district: location.district } : {}),
        ...(location?.area ? { area: location.area } : {}),
        ...(location?.address && !record.address.trim() ? { address: location.address } : {}),
      };
      if (!location) skipped += 1;
      await prisma.facility.update({
        where: { id: record.id },
        data: locationData,
      });
      if (location?.city) updated += 1;

      if ((index + 1) % 50 === 0 || index + 1 === records.length) {
        console.log(`Processed ${index + 1}/${records.length} hospital locations.`);
      }
    }

    console.log(`Added sourced city details to ${updated} hospital listings; ${skipped} received no safe location match.`);
    if (failures.length) {
      console.error(`${failures.length} location lookups failed. Re-run the command to retry missing records.`);
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Hospital location enrichment failed:", error);
  process.exitCode = 1;
});
