import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, MapPin, Phone, Clock, ChevronRight, Stethoscope, Navigation } from "lucide-react";
const { prisma } = require("@/lib/prisma");

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const facility = await prisma.facility.findFirst({
    where: { slug: params.slug, isDirectoryActive: true },
    select: { name: true, city: true },
  });
  return facility
    ? { title: `${facility.name} — ${facility.city} | tandrust.pk` }
    : { title: "Healthcare Facility | tandrust.pk" };
}

export default async function FacilityDetailsPage({ params }) {
  const facility = await prisma.facility.findFirst({ where: { slug: params.slug, isDirectoryActive: true } });
  if (!facility) notFound();

  const address = [facility.address, facility.area, facility.city, facility.province].filter(Boolean).join(", ");
  const doctors = await prisma.provider.findMany({
    where: {
      facilityId: facility.id,
      isVerified: true,
      verificationStatus: "APPROVED",
    },
    select: { id: true, title: true, fullName: true, slug: true, specialty: true },
    orderBy: { fullName: "asc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="hover:text-brand-teal transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/services" className="hover:text-brand-teal transition-colors">Healthcare Services</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/services/hospitals" className="hover:text-brand-teal transition-colors">Facilities</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold">{facility.name}</span>
      </nav>

      <section className="bg-white rounded-3xl p-6 sm:p-10 border border-brand-border shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-blue">
          <Building2 className="w-4 h-4" />
          <span>{facility.type.replaceAll("_", " ")}</span>
          {facility.isVerified && <span className="text-emerald-700">• Verified facility</span>}
        </div>
        {facility.dataSource === "OPENSTREETMAP" && facility.sourceUrl && (
          <p className="mt-2 text-xs text-brand-muted">
            Community-mapped listing from{" "}
            <a href={facility.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-teal underline">
              OpenStreetMap
            </a>
            . Verify details with the facility; this is not official government verification.
          </p>
        )}
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-brand-navy">{facility.name}</h1>
        {facility.description && (
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-brand-muted">{facility.description}</p>
        )}

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-brand-border pt-5 text-sm text-brand-muted">
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-teal" />
            <span>{address || "Address not listed"}</span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="w-4 h-4 flex-shrink-0 text-brand-teal" />
            <span>{facility.openingHours}</span>
          </p>
          <p className="flex items-center gap-2 font-semibold text-brand-navy">
            <Phone className="w-4 h-4 flex-shrink-0 text-brand-teal" />
            {facility.phone
              ? <a href={`tel:${facility.phone}`} className="hover:underline">{facility.phone}</a>
              : <span>Contact number not listed</span>}
          </p>
          {facility.emergencyPhone && (
            <p className="flex items-center gap-2 font-semibold text-red-700">
              <Phone className="w-4 h-4 flex-shrink-0" />
              <span>Emergency: <a href={`tel:${facility.emergencyPhone}`} className="hover:underline">{facility.emergencyPhone}</a></span>
            </p>
          )}
        </div>
        {facility.latitude !== null && facility.longitude !== null && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${facility.latitude}&mlon=${facility.longitude}#map=16/${facility.latitude}/${facility.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-brand-border px-4 py-2 text-sm font-semibold text-brand-teal hover:bg-brand-bg"
          >
            <Navigation className="h-4 w-4" />
            View map location
          </a>
        )}
        {(facility.type === "HOSPITAL" || facility.availableServices || facility.specializations || facility.hospitalCategories) && (
          <div className="mt-6 grid gap-4 border-t border-brand-border pt-5 sm:grid-cols-2">
            {facility.type === "HOSPITAL" && (
              <div>
                <h2 className="text-sm font-bold text-brand-navy">Hospital type</h2>
                <p className="mt-1 text-sm text-brand-muted">
                  {facility.hospitalCategories
                    ? facility.hospitalCategories.split(",").map((item) => item.trim().replaceAll("_", " ")).join(", ")
                    : "Not listed"}
                </p>
              </div>
            )}
            <div>
              <h2 className="text-sm font-bold text-brand-navy">Available services</h2>
              <p className="mt-1 text-sm text-brand-muted">{facility.availableServices || "Not listed"}</p>
            </div>
            <div>
              <h2 className="text-sm font-bold text-brand-navy">Specializations</h2>
              <p className="mt-1 text-sm text-brand-muted">
                {[facility.specializations, ...doctors.map((doctor) => doctor.specialty)]
                  .filter(Boolean)
                  .flatMap((value) => value.split(","))
                  .map((value) => value.trim())
                  .filter((value, index, list) => list.indexOf(value) === index)
                  .join(", ") || "Not listed"}
              </p>
            </div>
          </div>
        )}
      </section>

      {doctors.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-brand-navy">Verified doctors at this facility</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {doctors.map((doctor) => (
              <Link key={doctor.id} href={`/services/${doctor.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-brand-border bg-white p-4 hover:border-brand-teal/40 hover:shadow-sm">
                <Stethoscope className="w-5 h-5 text-brand-teal" />
                <span>
                  <span className="block font-semibold text-brand-navy">{doctor.title} {doctor.fullName}</span>
                  <span className="text-xs text-brand-muted">{doctor.specialty}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
