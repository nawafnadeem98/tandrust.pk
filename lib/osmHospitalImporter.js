const PUNJAB_OSM_RELATION_ID = 357988;

const OVERPASS_ENDPOINTS = [
  "https://overpass.osm.ch/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

const CITY_ALIASES = new Map([
  ["faislabad", "Faisalabad"],
  ["فیصل آباد", "Faisalabad"],
  ["lahore", "Lahore"],
  ["لاہور", "Lahore"],
  ["multan", "Multan"],
  ["ملتان", "Multan"],
  ["rawalpindi", "Rawalpindi"],
  ["راولپنڈی", "Rawalpindi"],
  ["gujranwala", "Gujranwala"],
  ["گوجرانوالہ", "Gujranwala"],
  ["gujrat", "Gujrat"],
  ["گجرات", "Gujrat"],
  ["bahawalpur", "Bahawalpur"],
  ["بہاولپور", "Bahawalpur"],
  ["sialkot", "Sialkot"],
  ["سیالکوٹ", "Sialkot"],
  ["sheikhupura", "Sheikhupura"],
  ["شیخوپورہ", "Sheikhupura"],
  ["رحیم یار خان", "Rahim Yar Khan"],
  ["ساہیوال", "Sahiwal"],
  ["سرگودھا", "Sargodha"],
  ["جھنگ", "Jhang"],
  ["قصور", "Kasur"],
  ["وہاڑی", "Vehari"],
  ["خانیوال", "Khanewal"],
  ["چکوال", "Chakwal"],
  ["اوکاڑہ", "Okara"],
  ["جہلم", "Jhelum"],
  ["مظفرگڑھ", "Muzaffargarh"],
  ["ڈیرہ غازی خان", "Dera Ghazi Khan"],
  ["بہاولنگر", "Bahawalnagar"],
  ["حافظ آباد", "Hafizabad"],
  ["ٹوبہ ٹیک سنگھ", "Toba Tek Singh"],
  ["پاکپتن", "Pakpattan"],
  ["نارووال", "Narowal"],
  ["چنیوٹ", "Chiniot"],
  ["بھکر", "Bhakkar"],
  ["میانوالی", "Mianwali"],
  ["لیہ", "Layyah"],
  ["راجن پور", "Rajanpur"],
]);

function firstTag(tags, ...keys) {
  for (const key of keys) {
    const value = tags[key]?.trim();
    if (value) return value;
  }
  return "";
}

function normalizeCity(value) {
  const city = value.trim().replace(/\s+/g, " ");
  return CITY_ALIASES.get(city.toLocaleLowerCase()) || city;
}

function splitTagValues(value) {
  return value
    ? [...new Set(value.split(/[;,]/).map((item) => item.trim()).filter(Boolean))]
    : [];
}

function getHospitalCategories(tags) {
  const categories = new Set();
  const operatorType = (tags["operator:type"] || tags.ownership || "").toLowerCase();
  const operator = (tags.operator || "").toLowerCase();
  if (
    ["government", "public"].includes(operatorType) ||
    /\b(government|govt|public)\b/.test(operator)
  ) categories.add("GOVERNMENT");
  if (operatorType === "private" || operator === "private") categories.add("PRIVATE");
  if (tags.teaching === "yes" || tags.hospital === "teaching") categories.add("TEACHING");
  return [...categories].join(",");
}

function getFacilityCoordinates(element) {
  return {
    latitude: element.lat ?? element.center?.lat ?? null,
    longitude: element.lon ?? element.center?.lon ?? null,
  };
}

function getFacilityAddress(tags) {
  const fullAddress = firstTag(tags, "addr:full");
  if (fullAddress) return fullAddress;
  return [
    firstTag(tags, "addr:housenumber"),
    firstTag(tags, "addr:street"),
    firstTag(tags, "addr:place"),
    firstTag(tags, "addr:postcode"),
  ].filter(Boolean).join(", ");
}

function mapOsmHospital(element, importedAt = new Date()) {
  const tags = element.tags || {};
  const name = firstTag(tags, "name:en", "name", "name:ur");
  if (!name || !["node", "way", "relation"].includes(element.type) || !element.id) return null;

  const coordinates = getFacilityCoordinates(element);
  const specializations = splitTagValues(
    firstTag(tags, "healthcare:speciality", "healthcare:specialty", "medical_specialty")
  ).join(",");
  const availableServices = [
    tags.emergency ? `Emergency: ${tags.emergency}` : "",
    tags["healthcare:service"] ? `Healthcare service: ${tags["healthcare:service"]}` : "",
    tags.beds ? `Beds: ${tags.beds}` : "",
    tags.wheelchair ? `Wheelchair access: ${tags.wheelchair}` : "",
  ].filter(Boolean).join("; ");
  const osmType = element.type;
  const osmId = String(element.id);
  const sourceRecordId = `${osmType}/${osmId}`;

  return {
    name,
    slug: `osm-hospital-${osmType}-${osmId}`,
    type: "HOSPITAL",
    description: null,
    address: getFacilityAddress(tags),
    area: firstTag(tags, "addr:suburb", "addr:neighbourhood", "addr:quarter"),
    city: normalizeCity(firstTag(tags, "addr:city:en", "addr:city", "addr:town", "addr:village", "addr:municipality", "is_in:city")),
    district: firstTag(tags, "addr:district", "addr:county", "is_in:district"),
    province: "Punjab",
    phone: firstTag(tags, "contact:phone", "phone", "telephone"),
    hospitalCategories: getHospitalCategories(tags),
    specializations,
    availableServices,
    emergencyPhone: firstTag(tags, "contact:emergency:phone", "emergency:phone", "phone:emergency"),
    email: firstTag(tags, "contact:email", "email"),
    openingHours: firstTag(tags, "opening_hours") || "Not listed",
    isEmergency24x7: tags.emergency === "24/7",
    isVerified: false,
    ...coordinates,
    isDemonstration: false,
    dataSource: "OPENSTREETMAP",
    sourceRecordId,
    sourceUrl: `https://www.openstreetmap.org/${osmType}/${osmId}`,
    sourceUpdatedAt: element.timestamp ? new Date(element.timestamp) : null,
    sourceLastSeenAt: importedAt,
    isDirectoryActive: true,
  };
}

function distanceMeters(first, second) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.latitude - first.latitude);
  const longitudeDifference = radians(second.longitude - first.longitude);
  const latitudeOne = radians(first.latitude);
  const latitudeTwo = radians(second.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDifference / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function hospitalDataScore(hospital) {
  return [
    hospital.city,
    hospital.address,
    hospital.area,
    hospital.phone,
    hospital.emergencyPhone,
    hospital.email,
    hospital.hospitalCategories,
    hospital.specializations,
    hospital.availableServices,
    hospital.openingHours !== "Not listed" ? hospital.openingHours : "",
  ].filter(Boolean).length;
}

function deduplicateOsmHospitals(hospitals) {
  const unique = [];
  for (const hospital of hospitals) {
    const duplicateIndex = unique.findIndex((candidate) => {
      if (
        candidate.name.trim().toLocaleLowerCase() !== hospital.name.trim().toLocaleLowerCase() ||
        candidate.city.trim().toLocaleLowerCase() !== hospital.city.trim().toLocaleLowerCase() ||
        candidate.address.trim().toLocaleLowerCase() !== hospital.address.trim().toLocaleLowerCase() ||
        candidate.latitude === null || candidate.longitude === null ||
        hospital.latitude === null || hospital.longitude === null
      ) return false;
      return distanceMeters(candidate, hospital) <= 100;
    });

    if (duplicateIndex === -1) {
      unique.push(hospital);
    } else if (hospitalDataScore(hospital) > hospitalDataScore(unique[duplicateIndex])) {
      unique[duplicateIndex] = hospital;
    }
  }
  return unique;
}

function createPunjabHospitalQuery() {
  const areaId = 3600000000 + PUNJAB_OSM_RELATION_ID;
  return `[out:json][timeout:180];area(${areaId})->.punjab;(nwr["amenity"="hospital"](area.punjab);nwr["healthcare"="hospital"](area.punjab););out center meta;`;
}

async function fetchOsmHospitals(fetchImpl = fetch) {
  const query = createPunjabHospitalQuery();
  const errors = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 210_000);
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json",
          "User-Agent": "Tandrust.pk hospital directory importer",
        },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (result.remark) throw new Error(`Overpass reported an incomplete result: ${result.remark}`);
      if (!Array.isArray(result.elements) || result.elements.length === 0) {
        throw new Error("Overpass returned no hospital features; refusing to import an empty directory.");
      }
      return result.elements;
    } catch (error) {
      errors.push(`${endpoint}: ${error.message}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`Could not download Punjab hospital data from OpenStreetMap.\n${errors.join("\n")}`);
}

async function importOsmHospitals(prisma, elements, importedAt = new Date()) {
  const hospitals = deduplicateOsmHospitals(
    elements.map((element) => mapOsmHospital(element, importedAt)).filter(Boolean)
  );
  if (hospitals.length === 0) {
    throw new Error("No named hospital features were available; refusing to deactivate existing listings.");
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.facility.updateMany({
      where: { dataSource: "OPENSTREETMAP" },
      data: { isDirectoryActive: false },
    });

    for (let index = 0; index < hospitals.length; index += 50) {
      await Promise.all(hospitals.slice(index, index + 50).map((hospital) =>
        transaction.facility.upsert({
          where: { sourceRecordId: hospital.sourceRecordId },
          create: hospital,
          update: hospital,
        })
      ));
    }
  }, { maxWait: 10_000, timeout: 120_000 });

  return hospitals.length;
}

module.exports = {
  createPunjabHospitalQuery,
  deduplicateOsmHospitals,
  fetchOsmHospitals,
  importOsmHospitals,
  mapOsmHospital,
  normalizeCity,
};
