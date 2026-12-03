import { NextResponse } from "next/server";
import { searchPublicPages } from "@/lib/searchPages";
const { prisma } = require("@/lib/prisma");

const SEARCH_TYPES = new Set([
  "all", "conditions", "medicines", "symptoms", "providers", "facilities", "services", "articles",
]);
const FACILITY_TYPES = [
  "HOSPITAL", "CLINIC", "PHARMACY", "LABORATORY", "DENTAL", "EYE_CARE",
  "MENTAL_HEALTH", "PHYSIOTHERAPY", "MATERNITY", "REHABILITATION",
];
const FACILITY_TYPE_LABELS = {
  HOSPITAL: ["hospital", "hospitals"],
  CLINIC: ["clinic", "clinics"],
  PHARMACY: ["pharmacy", "pharmacies"],
  LABORATORY: ["laboratory", "laboratories", "lab", "labs"],
  DENTAL: ["dental", "dentist", "dentists"],
  EYE_CARE: ["eye care", "ophthalmology"],
  MENTAL_HEALTH: ["mental health", "psychiatry"],
  PHYSIOTHERAPY: ["physiotherapy", "physio"],
  MATERNITY: ["maternity", "obstetrics"],
  REHABILITATION: ["rehabilitation", "rehab"],
};

function emptyResults() {
  return {
    conditions: [],
    medicines: [],
    symptoms: [],
    providers: [],
    facilities: [],
    articles: [],
    treatments: [],
    vaccinations: [],
    pages: [],
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const type = (searchParams.get("type") || "all").toLowerCase();
    const city = (searchParams.get("city") || "").trim();

    if (!SEARCH_TYPES.has(type)) {
      return NextResponse.json({ error: "Unsupported search category." }, { status: 400 });
    }
    if (!q || q.length > 100) {
      return NextResponse.json({ error: "Enter a search term between 1 and 100 characters." }, { status: 400 });
    }
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        { error: "Search is unavailable until the database is configured." },
        { status: 503 }
      );
    }

    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      console.error("Search database is unavailable:", error);
      return NextResponse.json(
        { error: "Search is temporarily unavailable. Please try again later." },
        { status: 503 }
      );
    }

    const searchQuery = { contains: q, mode: "insensitive" };
    const results = emptyResults();
    const includeProviders = type === "all" || type === "providers";
    const includeFacilities = ["all", "facilities", "services"].includes(type);
    const matchingFacilityTypes = FACILITY_TYPES.filter((facilityType) =>
      FACILITY_TYPE_LABELS[facilityType].some((label) => label.includes(q.toLocaleLowerCase()))
    );

    const queries = [];
    if (type === "all" || type === "conditions") {
      queries.push(prisma.condition.findMany({
        where: {
          OR: [
            { name: searchQuery },
            { urduName: searchQuery },
            { overview: searchQuery },
            { category: searchQuery },
            { symptomsList: searchQuery },
            { causes: searchQuery },
            { riskFactors: searchQuery },
            { treatments: searchQuery },
            { selfCare: searchQuery },
            { prevention: searchQuery },
          ],
        },
        select: { id: true, name: true, slug: true, category: true, overview: true },
        orderBy: { name: "asc" },
        take: 8,
      }).then((items) => { results.conditions = items; }));
    }
    if (type === "all" || type === "medicines") {
      queries.push(prisma.medicine.findMany({
        where: {
          OR: [
            { name: searchQuery },
            { genericName: searchQuery },
            { brandNames: searchQuery },
            { category: searchQuery },
            { approvedUses: searchQuery },
            { formulations: searchQuery },
            { safetyInfo: searchQuery },
            { sideEffects: searchQuery },
            { seriousSideEffects: searchQuery },
            { precautions: searchQuery },
            { interactions: searchQuery },
          ],
        },
        select: { id: true, name: true, slug: true, genericName: true, brandNames: true, category: true },
        orderBy: { name: "asc" },
        take: 8,
      }).then((items) => { results.medicines = items; }));
    }
    if (type === "all" || type === "symptoms") {
      queries.push(prisma.symptom.findMany({
        where: {
          OR: [
            { name: searchQuery },
            { urduName: searchQuery },
            { description: searchQuery },
            { commonCauses: searchQuery },
            { selfCareTips: searchQuery },
            { immediateCareSign: searchQuery },
            { relatedConditions: searchQuery },
          ],
        },
        select: { id: true, name: true, slug: true, urgencyLevel: true, description: true },
        orderBy: { name: "asc" },
        take: 8,
      }).then((items) => { results.symptoms = items; }));
    }
    if (includeProviders) {
      queries.push(prisma.provider.findMany({
        where: {
          isVerified: true,
          verificationStatus: "APPROVED",
          ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
          OR: [
            { fullName: searchQuery },
            { specialty: searchQuery },
            { subSpecialties: searchQuery },
            { qualifications: searchQuery },
            { city: searchQuery },
            { province: searchQuery },
            { clinicAddress: searchQuery },
          ],
        },
        select: {
          id: true, title: true, fullName: true, slug: true, specialty: true,
          city: true, consultationFee: true, rating: true, clinicAddress: true,
        },
        orderBy: [{ rating: "desc" }, { fullName: "asc" }],
        take: 8,
      }).then((items) => { results.providers = items; }));
    }
    if (includeFacilities) {
      queries.push(prisma.facility.findMany({
        where: {
          isDirectoryActive: true,
          isDemonstration: false,
          ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
          OR: [
            { name: searchQuery },
            { description: searchQuery },
            { address: searchQuery },
            { area: searchQuery },
            { city: searchQuery },
            { district: searchQuery },
            { province: searchQuery },
            { phone: searchQuery },
            { hospitalCategories: searchQuery },
            { specializations: searchQuery },
            { availableServices: searchQuery },
            ...(matchingFacilityTypes.length ? [{ type: { in: matchingFacilityTypes } }] : []),
          ],
        },
        select: {
          id: true, name: true, slug: true, type: true, description: true,
          city: true, area: true, address: true, province: true, phone: true,
        },
        orderBy: [{ name: "asc" }],
        take: 8,
      }).then((items) => { results.facilities = items; }));
    }
    if (type === "all" || type === "articles") {
      queries.push(prisma.healthArticle.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { title: searchQuery },
            { urduTitle: searchQuery },
            { summary: searchQuery },
            { urduSummary: searchQuery },
            { tags: searchQuery },
            { content: searchQuery },
            { references: searchQuery },
          ],
        },
        select: { id: true, title: true, slug: true, category: true, summary: true, readTime: true },
        orderBy: { updatedAt: "desc" },
        take: 8,
      }).then((items) => { results.articles = items; }));
    }
    if (type === "all") {
      queries.push(prisma.treatment.findMany({
        where: {
          OR: [
            { name: searchQuery },
            { category: searchQuery },
            { description: searchQuery },
            { preparationInfo: searchQuery },
            { procedureSteps: searchQuery },
            { recoveryInfo: searchQuery },
            { risksAndBenefits: searchQuery },
          ],
        },
        select: { id: true, name: true, slug: true, category: true, description: true },
        orderBy: { name: "asc" },
        take: 8,
      }).then((items) => { results.treatments = items; }));
      queries.push(prisma.vaccinationInfo.findMany({
        where: {
          OR: [
            { title: searchQuery },
            { urduTitle: searchQuery },
            { targetAgeGroup: searchQuery },
            { diseasePrevented: searchQuery },
            { scheduleGuidance: searchQuery },
            { nationalProgramNotes: searchQuery },
          ],
        },
        select: { id: true, title: true, slug: true, targetAgeGroup: true, diseasePrevented: true },
        orderBy: { createdAt: "asc" },
        take: 8,
      }).then((items) => { results.vaccinations = items; }));
      results.pages = searchPublicPages(q);
    }

    await Promise.all(queries);
    const total = Object.values(results).reduce((count, items) => count + items.length, 0);
    return NextResponse.json({ query: q, total, results });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
