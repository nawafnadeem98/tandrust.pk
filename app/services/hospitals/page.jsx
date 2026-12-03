import React from "react";
import Link from "next/link";
import { Building2, MapPin, Phone, ChevronRight, Clock, Search, Stethoscope, ArrowLeft, ArrowRight, Navigation } from "lucide-react";
const { prisma } = require("@/lib/prisma");
const { HEALTHCARE_SPECIALTIES } = require("@/lib/constants");
import { PUNJAB_HOSPITAL_CITIES } from "@/lib/punjabHospitalCities";

export const revalidate = 60;

const PAGE_SIZE = 20;
const HOSPITAL_CATEGORIES = [
  { value: "GOVERNMENT", label: "Government" },
  { value: "PRIVATE", label: "Private" },
  { value: "TEACHING", label: "Teaching" },
  { value: "SPECIALIST", label: "Specialist" },
  { value: "UNCLASSIFIED", label: "Type not listed" },
];

function getParam(searchParams, key) {
  const value = searchParams?.[key];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export const metadata = {
  title: "Hospitals & Emergency Trauma Centers in Punjab | tandrust.pk",
  description:
    "Search listed Punjab hospitals by city, hospital type, services and specialty. Listings display information available in the Tandrust.pk directory.",
};

function getPageHref(searchParams, page) {
  const params = new URLSearchParams();
  for (const key of ["q", "city", "district", "hospitalType", "specialty"]) {
    const value = getParam(searchParams, key);
    if (value) params.set(key, value);
  }
  params.set("page", String(page));
  return `/services/hospitals?${params.toString()}`;
}

export default async function HospitalsDirectoryPage({ searchParams }) {
  const query = getParam(searchParams, "q").trim().slice(0, 100);
  const selectedCity = getParam(searchParams, "city") || "ALL";
  const selectedDistrict = getParam(searchParams, "district") || "ALL";
  const requestedHospitalType = getParam(searchParams, "hospitalType");
  const selectedHospitalType = HOSPITAL_CATEGORIES.some((item) => item.value === requestedHospitalType)
    ? requestedHospitalType
    : "ALL";
  const specialty = getParam(searchParams, "specialty").trim() || "ALL";
  const requestedPage = Number.parseInt(getParam(searchParams, "page") || "1", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [storedCities, storedDistricts, storedSpecialties, storedHospitalSpecializations] = await Promise.all([
    prisma.facility.findMany({
      where: { type: "HOSPITAL", isDemonstration: false, isDirectoryActive: true },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    }),
    prisma.facility.findMany({
      where: { type: "HOSPITAL", isDemonstration: false, isDirectoryActive: true, district: { not: null } },
      select: { district: true },
      distinct: ["district"],
      orderBy: { district: "asc" },
    }),
    prisma.facility.findMany({
      where: { type: "HOSPITAL", isDemonstration: false, isDirectoryActive: true, specializations: { not: null } },
      select: { specializations: true },
      distinct: ["specializations"],
    }),
    prisma.provider.findMany({
      where: {
        facilityId: { not: null },
        isVerified: true,
        verificationStatus: "APPROVED",
      },
      select: { specialty: true },
      distinct: ["specialty"],
      orderBy: { specialty: "asc" },
    }),
  ]);
  const cityNames = [
    ...PUNJAB_HOSPITAL_CITIES,
    ...storedCities.map((item) => item.city?.trim()).filter(Boolean),
  ];
  const availableCities = [...new Set(cityNames.map((cityName) =>
    PUNJAB_HOSPITAL_CITIES.find((knownCity) => knownCity.toLocaleLowerCase() === cityName.toLocaleLowerCase()) || cityName
  ))].sort((a, b) => a.localeCompare(b));
  const validCity = selectedCity === "ALL" || availableCities.some((city) => city.toLowerCase() === selectedCity.toLowerCase());
  const city = validCity ? selectedCity : "ALL";
  const availableDistricts = [...new Set(
    storedDistricts.map((item) => item.district?.trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));
  const validDistrict = selectedDistrict === "ALL" ||
    availableDistricts.some((districtName) => districtName.toLowerCase() === selectedDistrict.toLowerCase());
  const district = validDistrict ? selectedDistrict : "ALL";
  const specialties = [...new Set([
    ...HEALTHCARE_SPECIALTIES,
    ...storedHospitalSpecializations.flatMap((item) =>
      (item.specializations || "").split(",").map((value) => value.trim()).filter(Boolean)
    ),
    ...storedSpecialties.map((item) => item.specialty?.trim()).filter(Boolean),
  ])].sort((a, b) => a.localeCompare(b));
  const validSpecialty = specialty === "ALL" || specialties.some((item) => item.toLowerCase() === specialty.toLowerCase());

  const andFilters = [
    { type: "HOSPITAL" },
    { isDemonstration: false },
    { isDirectoryActive: true },
  ];
  if (city !== "ALL") andFilters.push({ city: { equals: city, mode: "insensitive" } });
  if (district !== "ALL") andFilters.push({ district: { equals: district, mode: "insensitive" } });
  if (selectedHospitalType === "UNCLASSIFIED") {
    andFilters.push({ OR: [{ hospitalCategories: "" }, { hospitalCategories: null }] });
  } else if (selectedHospitalType !== "ALL") {
    andFilters.push({ hospitalCategories: { contains: selectedHospitalType, mode: "insensitive" } });
  }
  if (query) {
    andFilters.push({
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { address: { contains: query, mode: "insensitive" } },
        { area: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { district: { contains: query, mode: "insensitive" } },
        { province: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
        { emergencyPhone: { contains: query, mode: "insensitive" } },
        { hospitalCategories: { contains: query, mode: "insensitive" } },
        { specializations: { contains: query, mode: "insensitive" } },
        { availableServices: { contains: query, mode: "insensitive" } },
      ],
    });
  }
  if (specialty !== "ALL" && validSpecialty) {
    andFilters.push({
      OR: [
        { specializations: { contains: specialty, mode: "insensitive" } },
        {
          providers: {
            some: {
              isVerified: true,
              verificationStatus: "APPROVED",
              OR: [
                { specialty: { contains: specialty, mode: "insensitive" } },
                { subSpecialties: { contains: specialty, mode: "insensitive" } },
              ],
            },
          },
        },
      ],
    });
  }
  const where = { AND: andFilters };

  const totalCount = await prisma.facility.count({ where });
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const currentPage = totalPages ? Math.min(page, totalPages) : 1;
  const [hospitals, linkedDoctors] = await Promise.all([
    prisma.facility.findMany({
      where,
      orderBy: [{ city: "asc" }, { name: "asc" }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.provider.findMany({
      where: {
        facilityId: { not: null },
        isVerified: true,
        verificationStatus: "APPROVED",
      },
      select: { facilityId: true, specialty: true, subSpecialties: true },
    }),
  ]);
  const specialtiesByFacility = new Map();
  for (const doctor of linkedDoctors) {
    const current = specialtiesByFacility.get(doctor.facilityId) || [];
    current.push(doctor.specialty, ...(doctor.subSpecialties || "").split(","));
    specialtiesByFacility.set(doctor.facilityId, current);
  }

  const startItem = totalCount ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalCount);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
          <Link href="/" className="transition-colors hover:text-brand-teal">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/services" className="transition-colors hover:text-brand-teal">Healthcare Services</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-brand-navy">Hospitals</span>
        </nav>

        <header className="space-y-4 rounded-3xl border border-brand-border bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-blue">
            <Building2 className="h-4 w-4" />
            <span>Punjab Hospital Directory</span>
          </div>
          <h1 className="text-3xl font-extrabold text-brand-navy sm:text-4xl">Search Hospitals Across Punjab</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-brand-muted sm:text-base">
            Search listed hospitals by name, address, city, district, hospital type or specialty. Listings show only information recorded in the Tandrust.pk directory; please confirm contact details with the facility.
          </p>
          <p className="max-w-3xl text-xs leading-relaxed text-brand-muted">
            OpenStreetMap entries are community-maintained and may be incomplete; they are not official government verification.
            {" "}Some entries do not include city, ownership, phone, specialty or service details, so missing facts are left unlisted rather than inferred.
            {" "}Map data ©{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="font-semibold text-brand-teal underline">
              OpenStreetMap contributors
            </a>{" "}under the{" "}
            <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer" className="font-semibold text-brand-teal underline">
              Open Database License
            </a>.
          </p>

          <form method="GET" action="/services/hospitals" className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-5">
            <label className="relative">
              <span className="sr-only">Search hospital name or location</span>
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-brand-muted" />
              <input
                type="search"
                name="q"
                maxLength={100}
                defaultValue={query}
                placeholder="Hospital, address or location"
                className="w-full rounded-xl border border-brand-border bg-brand-bg py-2.5 pl-10 pr-3 text-xs text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </label>
            <label>
              <span className="sr-only">Filter by Punjab city</span>
              <select
                name="city"
                defaultValue={city}
                className="w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-blue"
              >
                <option value="ALL">All Punjab cities</option>
                {availableCities.map((cityName) => <option key={cityName} value={cityName}>{cityName}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by Punjab district</span>
              <select
                name="district"
                defaultValue={district}
                className="w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-blue"
              >
                <option value="ALL">All districts</option>
                {availableDistricts.map((districtName) => <option key={districtName} value={districtName}>{districtName}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by hospital type</span>
              <select
                name="hospitalType"
                defaultValue={selectedHospitalType}
                className="w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-blue"
              >
                <option value="ALL">All hospital types</option>
                {HOSPITAL_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by specialty</span>
              <select
                name="specialty"
                defaultValue={validSpecialty ? specialty : "ALL"}
                className="w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-blue"
              >
                <option value="ALL">All specialties</option>
                {specialties.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-5">
              <button type="submit" className="rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark">
                Search hospitals
              </button>
              {(query || city !== "ALL" || district !== "ALL" || selectedHospitalType !== "ALL" || specialty !== "ALL") && (
                <Link href="/services/hospitals" className="rounded-xl border border-brand-border px-5 py-2.5 text-sm font-semibold text-brand-navy hover:bg-brand-bg">
                  Clear filters
                </Link>
              )}
            </div>
          </form>
        </header>

        <section aria-live="polite" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-navy">Hospitals</h2>
            <p className="text-xs text-brand-muted">
              {totalCount === 0 ? "No matching hospitals" : `Showing ${startItem}–${endItem} of ${totalCount} listed hospitals`}
            </p>
          </div>

          {hospitals.length === 0 ? (
            <div className="rounded-3xl border border-brand-border bg-white p-8 text-center sm:p-10">
              <Building2 className="mx-auto h-9 w-9 text-brand-muted" />
              <p className="mt-3 font-bold text-brand-navy">No hospitals found</p>
              <p className="mt-2 text-sm text-brand-muted">Try another city, district, hospital name, type or specialty, or clear some filters.</p>
              {selectedHospitalType !== "ALL" && (
                <p className="mt-2 text-xs text-brand-muted">
                  Some listings do not include a hospital-type classification; clear this filter to see unclassified entries.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {hospitals.map((hospital) => {
                const categories = (hospital.hospitalCategories || "")
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean);
                const specialtiesAtHospital = [
                  ...(hospital.specializations || "").split(","),
                  ...(specialtiesByFacility.get(hospital.id) || []),
                ].map((item) => item.trim()).filter(Boolean);
                const uniqueSpecialties = [...new Set(specialtiesAtHospital)];
                const address = [
                  hospital.address,
                  hospital.area,
                  hospital.district && hospital.district.toLowerCase() !== hospital.city.toLowerCase() ? hospital.district : null,
                  hospital.city || "City not listed",
                  hospital.province,
                ].filter(Boolean).join(", ");

                return (
                  <article key={hospital.id} className="flex flex-col justify-between rounded-3xl border border-brand-border bg-white p-5 transition-shadow hover:shadow-lg sm:p-6">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        {categories.length > 0 ? categories.map((category) => (
                          <span key={category} className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800">
                            {category.replaceAll("_", " ")}
                          </span>
                        )) : (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Hospital type not listed
                          </span>
                        )}
                        {hospital.isEmergency24x7 && (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
                            24/7 Emergency
                          </span>
                        )}
                        {hospital.dataSource === "OPENSTREETMAP" && hospital.sourceUrl && (
                          <a
                            href={hospital.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 underline"
                          >
                            OpenStreetMap source
                          </a>
                        )}
                      </div>

                      <h3 className="text-lg font-bold leading-snug text-brand-navy">
                        <Link href={`/services/facilities/${hospital.slug}`} className="hover:text-brand-teal">
                          {hospital.name}
                        </Link>
                      </h3>
                      {hospital.description && <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-brand-muted">{hospital.description}</p>}

                      <div className="mt-4 space-y-2 border-t border-brand-border/60 pt-3 text-xs text-brand-muted">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-teal" />
                          <span>{address || "Address not listed"}</span>
                        </p>
                        {hospital.latitude !== null && hospital.longitude !== null && (
                          <a
                            href={`https://www.openstreetmap.org/?mlat=${hospital.latitude}&mlon=${hospital.longitude}#map=16/${hospital.latitude}/${hospital.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-brand-teal underline"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            View map location
                          </a>
                        )}
                        <p className="flex items-center gap-1.5 font-bold text-brand-navy">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-brand-teal" />
                          {hospital.phone
                            ? <a href={`tel:${hospital.phone}`} className="hover:underline">{hospital.phone}</a>
                            : <span>Contact number not listed</span>}
                        </p>
                        {hospital.emergencyPhone && (
                          <p className="flex items-center gap-1.5 font-semibold text-red-700">
                            <Phone className="h-3.5 w-3.5 shrink-0" />
                            <span>Emergency: <a href={`tel:${hospital.emergencyPhone}`} className="hover:underline">{hospital.emergencyPhone}</a></span>
                          </p>
                        )}
                        {hospital.openingHours && (
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>{hospital.openingHours}</span>
                          </p>
                        )}
                        <p className="flex items-start gap-1.5">
                          <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-teal" />
                          <span>
                            <strong className="text-brand-navy">Specialties:</strong>{" "}
                            {uniqueSpecialties.length ? uniqueSpecialties.join(", ") : "Not listed"}
                          </span>
                        </p>
                        <p>
                          <strong className="text-brand-navy">Services:</strong>{" "}
                          {hospital.availableServices || "Not listed"}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/services/facilities/${hospital.slug}`}
                      className="mt-5 block rounded-xl bg-brand-navy py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                    >
                      View hospital details
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Hospital results pages" className="flex items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white p-3">
              {currentPage > 1 ? (
                <Link href={getPageHref(searchParams, currentPage - 1)} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-brand-teal hover:bg-brand-mint">
                  <ArrowLeft className="h-4 w-4" /> Previous
                </Link>
              ) : <span />}
              <span className="text-xs font-medium text-brand-muted">Page {currentPage} of {totalPages}</span>
              {currentPage < totalPages ? (
                <Link href={getPageHref(searchParams, currentPage + 1)} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-brand-teal hover:bg-brand-mint">
                  Next <ArrowRight className="h-4 w-4" />
                </Link>
              ) : <span />}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
