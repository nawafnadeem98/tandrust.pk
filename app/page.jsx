import React from "react";
import Link from "next/link";
import {
  Search,
  Stethoscope,
  Building2,
  Pill,
  FlaskConical,
  Activity,
  CalendarCheck,
  Baby,
  Brain,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  PhoneCall,
  MapPin,
  Clock,
  Sparkles,
  BookOpen,
  HeartPulse,
} from "lucide-react";
import HeroSearch from "@/components/ui/HeroSearch";
const { prisma } = require("@/lib/prisma");

export const revalidate = 60; // Revalidate every minute

async function getHomepageData() {
  try {
    const [conditions, medicines, featuredArticles, providers, facilities] = await Promise.all([
      prisma.condition.findMany({
        take: 6,
        orderBy: { name: "asc" },
      }),
      prisma.medicine.findMany({
        take: 6,
        orderBy: { name: "asc" },
      }),
      prisma.healthArticle.findMany({
        where: { status: "PUBLISHED" },
        take: 3,
        orderBy: { publishedAt: "desc" },
      }),
      prisma.provider.findMany({
        where: { isVerified: true },
        take: 4,
        orderBy: { rating: "desc" },
      }),
      prisma.facility.findMany({
        take: 3,
        orderBy: { name: "asc" },
      }),
    ]);

    return { conditions, medicines, featuredArticles, providers, facilities };
  } catch (error) {
    console.error("Error loading homepage data:", error);
    return {
      conditions: [],
      medicines: [],
      featuredArticles: [],
      providers: [],
      facilities: [],
    };
  }
}

export default async function HomePage() {
  const { conditions, medicines, featuredArticles, providers, facilities } = await getHomepageData();

  const popularTasks = [
    {
      title: "Check Your Symptoms",
      desc: "Answer simple questions to get personalised health guidance",
      href: "/health/symptom-checker",
      icon: Activity,
      color: "bg-red-50 text-red-700 border-red-100",
    },
    {
      title: "Find a Doctor",
      desc: "Search PMC registered specialists in your city",
      href: "/services/doctors",
      icon: Stethoscope,
      color: "bg-emerald-50 text-emerald-700 border-emerald-100",
    },
    {
      title: "Find a Hospital",
      desc: "24/7 emergency rooms & tertiary care centers",
      href: "/services/hospitals",
      icon: Building2,
      color: "bg-blue-50 text-blue-700 border-blue-100",
    },
    {
      title: "Explore Medicines",
      desc: "Uses, safety, and brand names verified by DRAP",
      href: "/medicines",
      icon: Pill,
      color: "bg-teal-50 text-teal-700 border-teal-100",
    },
    {
      title: "Find a Laboratory",
      desc: "Diagnostic tests, pathology & home sampling",
      href: "/services/laboratories",
      icon: FlaskConical,
      color: "bg-purple-50 text-purple-700 border-purple-100",
    },
    {
      title: "Understand Symptoms",
      desc: "Symptom guidance and when to seek urgent care",
      href: "/health/symptoms",
      icon: Activity,
      color: "bg-amber-50 text-amber-800 border-amber-100",
    },
    {
      title: "Book a Consultation",
      desc: "Schedule in-person clinic visits or video consults",
      href: "/appointments",
      icon: CalendarCheck,
      color: "bg-cyan-50 text-cyan-800 border-cyan-100",
    },
    {
      title: "Child Vaccinations",
      desc: "Official Pakistan National EPI schedule",
      href: "/family-health/vaccinations",
      icon: Baby,
      color: "bg-rose-50 text-rose-700 border-rose-100",
    },
    {
      title: "Calculate Your BMI",
      desc: "South Asian healthy weight range & waist measurement",
      href: "/live-well/bmi-calculator",
      icon: HeartPulse,
      color: "bg-indigo-50 text-indigo-700 border-indigo-100",
    },
    {
      title: "Mental Health Support",
      desc: "Anxiety, depression, stress & wellbeing resources",
      href: "/live-well/mental-wellbeing",
      icon: Brain,
      color: "bg-violet-50 text-violet-700 border-violet-100",
    },
  ];

  return (
    <div className="space-y-16 pb-20">
      {/* 1. Hero Section */}
      <section className="relative bg-gradient-to-b from-brand-mint/60 via-brand-bg to-brand-bg pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-brand-border/60">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Column: Headline and Search */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-teal/10 border border-brand-teal/20 text-brand-teal text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Your Health. Your Care. Your Pakistan.</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-brand-navy tracking-tight leading-tight">
                Your health, all in one place.
              </h1>

              <p className="text-base sm:text-lg text-brand-muted max-w-2xl leading-relaxed">
                Explore trusted health information, discover verified healthcare services, and make informed decisions about your wellbeing across Pakistan.
              </p>

              {/* Large Functional Multi-Category Search Field */}
              <HeroSearch />

              {/* Quick Suggestion Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-brand-muted pt-1">
                <span className="font-semibold text-brand-navy">Popular:</span>
                <Link
                  href="/health/conditions/dengue-fever"
                  className="px-2.5 py-1 bg-white hover:bg-brand-mint text-brand-navy rounded-lg border border-brand-border transition-colors"
                >
                  Dengue Fever
                </Link>
                <Link
                  href="/health/conditions/type-2-diabetes"
                  className="px-2.5 py-1 bg-white hover:bg-brand-mint text-brand-navy rounded-lg border border-brand-border transition-colors"
                >
                  Type 2 Diabetes
                </Link>
                <Link
                  href="/medicines/paracetamol"
                  className="px-2.5 py-1 bg-white hover:bg-brand-mint text-brand-navy rounded-lg border border-brand-border transition-colors"
                >
                  Paracetamol
                </Link>
                <Link
                  href="/family-health/vaccinations"
                  className="px-2.5 py-1 bg-white hover:bg-brand-mint text-brand-navy rounded-lg border border-brand-border transition-colors"
                >
                  EPI Vaccines
                </Link>
                <Link
                  href="/emergency"
                  className="px-2.5 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg border border-red-200 font-medium transition-colors"
                >
                  Rescue 1122
                </Link>
              </div>

              {/* Quick CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/services"
                  className="px-5 py-2.5 bg-brand-navy hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shadow-sm"
                >
                  <Building2 className="w-4 h-4 text-brand-mint" />
                  <span>Find Healthcare Services</span>
                </Link>
                <Link
                  href="/health"
                  className="px-5 py-2.5 bg-white hover:bg-brand-mint/50 border border-brand-border text-brand-navy rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shadow-2xs"
                >
                  <BookOpen className="w-4 h-4 text-brand-teal" />
                  <span>Browse Health A–Z</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Hero Visual Graphic with Authentic Health Badges */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-xl border border-brand-border/80 space-y-5">
                <div className="flex items-center justify-between border-b border-brand-border pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-brand-mint text-brand-teal flex items-center justify-center font-bold">
                      <HeartPulse className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-brand-navy text-sm">National Health Portal</h3>
                      <p className="text-xs text-brand-muted">Clinical Directory for Pakistan</p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Live Verified
                  </span>
                </div>

                {/* Quick stats grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-brand-bg rounded-xl border border-brand-border/60">
                    <p className="text-brand-muted">Verified Doctors</p>
                    <p className="text-lg font-bold text-brand-navy mt-0.5">PMDC / PMC</p>
                    <p className="text-[10px] text-brand-teal font-medium mt-1">Credentials Checked</p>
                  </div>
                  <div className="p-3 bg-brand-bg rounded-xl border border-brand-border/60">
                    <p className="text-brand-muted">Medicine Guides</p>
                    <p className="text-lg font-bold text-brand-navy mt-0.5">DRAP Aligned</p>
                    <p className="text-[10px] text-brand-teal font-medium mt-1">Safety & Dosages</p>
                  </div>
                </div>

                {/* Emergency Fast Dial Callout */}
                <div className="p-3.5 bg-red-50 rounded-2xl border border-red-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-red-900">Life-Threatening Emergency?</p>
                      <p className="text-[11px] text-red-700">Dial 1122 immediately</p>
                    </div>
                  </div>
                  <a
                    href="tel:1122"
                    className="px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Call 1122
                  </a>
                </div>

                <div className="text-[11px] text-brand-muted flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-teal flex-shrink-0" />
                  <span>No commercial ads. Governed by evidence-informed editorial policies.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Healthcare Tasks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy tracking-tight">
            Popular healthcare tasks
          </h2>
          <p className="text-sm text-brand-muted mt-2">
            Quickly access trusted services and clinical guidance tailored for Pakistan
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularTasks.map((task) => {
            const Icon = task.icon;
            return (
              <Link
                key={task.title}
                href={task.href}
                className="group p-5 bg-white rounded-2xl border border-brand-border hover:border-brand-teal/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border ${task.color} group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-brand-navy group-hover:text-brand-teal transition-colors text-base mb-1">
                    {task.title}
                  </h3>
                  <p className="text-xs text-brand-muted leading-relaxed">{task.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-brand-border/40 flex items-center text-xs font-semibold text-brand-teal group-hover:translate-x-1 transition-transform">
                  <span>Open task</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Health A–Z Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                Clinical Reference
              </span>
              <h2 className="text-2xl font-bold text-brand-navy mt-1">Health A–Z Directory</h2>
              <p className="text-xs sm:text-sm text-brand-muted mt-1">
                Browse verified health conditions, symptoms, and medical procedures
              </p>
            </div>
            <Link
              href="/health"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-mint text-brand-teal-dark hover:bg-brand-teal hover:text-white rounded-xl text-xs font-semibold transition-colors"
            >
              <span>View Full A–Z Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {conditions.map((item) => (
              <Link
                key={item.id}
                href={`/health/conditions/${item.slug}`}
                className="p-4 rounded-2xl bg-brand-bg/60 hover:bg-brand-mint/40 border border-brand-border/60 hover:border-brand-teal/30 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-brand-navy group-hover:text-brand-teal transition-colors text-sm">
                    {item.name}
                  </h3>
                  {item.urduName && (
                    <span className="text-xs text-brand-muted font-urdu">{item.urduName}</span>
                  )}
                </div>
                <p className="text-xs text-brand-muted line-clamp-2 mt-2 leading-relaxed">
                  {item.overview}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-brand-teal font-medium">
                  <span>{item.category}</span>
                  <span className="flex items-center gap-0.5">
                    Read guide <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Health Topics (Articles from DB) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
              Evidence-Informed
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy mt-1">
              Featured Health Topics
            </h2>
            <p className="text-xs sm:text-sm text-brand-muted mt-1">
              Articles and guidance clinically reviewed by certified Pakistani specialists
            </p>
          </div>
          <Link
            href="/live-well"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-teal hover:underline"
          >
            <span>Explore all articles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredArticles.map((article) => (
            <article
              key={article.id}
              className="bg-white rounded-2xl border border-brand-border overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {article.coverImage && (
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={article.coverImage}
                      alt={article.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-brand-navy/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {article.category}
                    </div>
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-center gap-2 text-[11px] text-brand-muted mb-2">
                    <Clock className="w-3 h-3" />
                    <span>{article.readTime} min read</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-medium">Reviewed by {article.reviewerName}</span>
                  </div>
                  <h3 className="font-bold text-brand-navy text-base leading-snug hover:text-brand-teal transition-colors">
                    <Link href={`/live-well/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <p className="text-xs text-brand-muted mt-2 line-clamp-2 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-0">
                <Link
                  href={`/live-well/${article.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-teal hover:text-brand-teal-dark"
                >
                  <span>Read full guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Healthcare Services Near You (Verified Providers) */}
      <section className="bg-brand-mint/30 border-y border-brand-teal/20 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                Local Care Directory
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy mt-1">
                Verified healthcare providers
              </h2>
              <p className="text-xs sm:text-sm text-brand-muted mt-1">
                Find consultants, clinics, and tertiary teaching hospitals across Pakistani cities
              </p>
            </div>
            <Link
              href="/services/doctors"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-teal text-white hover:bg-brand-teal-dark rounded-xl text-xs font-semibold transition-colors shadow-sm"
            >
              <span>View All Doctors & Hospitals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {providers.map((dr) => (
              <div
                key={dr.id}
                className="bg-white rounded-2xl p-5 border border-brand-border shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 mb-1">
                        PMC Verified
                      </span>
                      <h3 className="font-bold text-brand-navy text-sm">
                        {dr.title} {dr.fullName}
                      </h3>
                      <p className="text-xs text-brand-teal font-medium mt-0.5">{dr.specialty}</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mt-2 font-mono">{dr.qualifications}</p>

                  <div className="mt-3 pt-3 border-t border-brand-border/60 text-xs text-brand-muted space-y-1">
                    <p className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-teal flex-shrink-0" />
                      <span className="truncate">{dr.city}, {dr.province}</span>
                    </p>
                    <p className="font-semibold text-brand-navy pt-1">
                      Fee: PKR {dr.consultationFee.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-brand-border">
                  <Link
                    href={`/services/${dr.slug}`}
                    className="block text-center py-2 bg-brand-mint text-brand-teal-dark hover:bg-brand-teal hover:text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    Book Appointment
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Live Well & Family Health Previews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Live Well Box */}
          <div className="bg-gradient-to-br from-white to-brand-mint/40 p-6 sm:p-8 rounded-3xl border border-brand-border shadow-xs space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
              Lifestyle & Prevention
            </span>
            <h3 className="text-2xl font-bold text-brand-navy">Live Well</h3>
            <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
              Practical guidance tailored for life in Pakistan: healthy eating with traditional desi foods, smog protection, physical activity, sleep, and mental wellbeing.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-semibold text-brand-navy">
              <Link href="/live-well/eat-well" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-mint transition-colors">
                🥗 Healthy Desi Diet
              </Link>
              <Link href="/live-well/physical-activity" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-mint transition-colors">
                🏃 Physical Activity
              </Link>
              <Link href="/live-well/sleep" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-mint transition-colors">
                😴 Sleep Hygiene
              </Link>
              <Link href="/live-well/mental-wellbeing" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-mint transition-colors">
                🧠 Mental Wellbeing
              </Link>
            </div>
          </div>

          {/* Family Health Box */}
          <div className="bg-gradient-to-br from-white to-brand-pale-blue/50 p-6 sm:p-8 rounded-3xl border border-brand-border shadow-xs space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
              Maternal & Pediatric Care
            </span>
            <h3 className="text-2xl font-bold text-brand-navy">Family Health</h3>
            <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
              Evidence-based antenatal milestones, newborn care in the first 40 days, childhood development, EPI immunization schedules, women's health, and healthy ageing.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-semibold text-brand-navy">
              <Link href="/family-health/pregnancy" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-pale-blue transition-colors">
                🤰 Safe Pregnancy Care
              </Link>
              <Link href="/family-health/baby" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-pale-blue transition-colors">
                👶 Newborn First 40 Days
              </Link>
              <Link href="/family-health/vaccinations" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-pale-blue transition-colors">
                💉 National EPI Schedule
              </Link>
              <Link href="/family-health/healthy-ageing" className="p-2.5 bg-white rounded-xl border border-brand-border hover:bg-brand-pale-blue transition-colors">
                👵 Senior Joint Health
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mental Health Hub */}
      <section className="py-14 bg-violet-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-violet-100 text-violet-700 mb-2">
                Mental Health
              </span>
              <h2 className="text-2xl font-bold text-brand-navy">Your mental health matters</h2>
              <p className="text-brand-muted text-sm mt-1">
                Free, evidence-based resources for anxiety, depression, stress, and emotional wellbeing — tailored for Pakistan.
              </p>
            </div>
            <Link href="/live-well/mental-wellbeing" className="shrink-0 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl transition-colors text-sm">
              Explore Mental Health →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: "Understanding Anxiety", desc: "Recognise signs and learn coping techniques", href: "/live-well/mental-wellbeing", emoji: "😰" },
              { title: "Depression & Mood", desc: "Pakistan-specific support and treatment pathways", href: "/live-well/mental-wellbeing", emoji: "💙" },
              { title: "Stress Management", desc: "Practical tools for everyday stress relief", href: "/live-well/mental-wellbeing", emoji: "🧘" },
              { title: "Crisis Support", desc: "Immediate help and helpline numbers", href: "/emergency", emoji: "🆘" },
            ].map((card) => (
              <Link key={card.title} href={card.href} className="bg-white rounded-2xl p-5 border border-violet-100 hover:shadow-lg hover:border-violet-300 transition-all group">
                <span className="text-3xl mb-3 block">{card.emoji}</span>
                <h3 className="font-semibold text-brand-navy text-sm mb-1 group-hover:text-violet-700 transition-colors">{card.title}</h3>
                <p className="text-brand-muted text-xs">{card.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* My Sehat Account / App Promotion */}
      <section className="py-14 bg-gradient-to-br from-brand-navy to-brand-teal-dark text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white mb-4">
                My Sehat Pakistan
              </span>
              <h2 className="text-3xl font-bold text-white mb-4">
                Your personal health account — all in one place
              </h2>
              <p className="text-white/80 text-base mb-6 leading-relaxed">
                Create your free Sehat Pakistan account to book appointments, access your medical history, manage family health records, and get personalised health reminders.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  "Book and manage appointments online",
                  "View your prescriptions and lab results",
                  "Track family vaccinations and milestones",
                  "Get personalised health reminders",
                  "Securely share records with your doctor",
                  "Access telehealth video consultations",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-white/90 text-sm">
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="px-6 py-3 bg-white text-brand-teal-dark font-bold rounded-xl hover:bg-brand-mint transition-colors shadow-lg"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3 border-2 border-white/50 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </div>
            <div className="hidden md:flex flex-col gap-4">
              {[
                { label: "Appointments Booked", value: "2.4M+", icon: "📅" },
                { label: "Verified Providers", value: "18,500+", icon: "🏥" },
                { label: "Health Articles", value: "3,200+", icon: "📖" },
                { label: "Active Patients", value: "890K+", icon: "👥" },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/10 rounded-2xl p-5 flex items-center gap-4 backdrop-blur-sm border border-white/20">
                  <span className="text-3xl">{stat.icon}</span>
                  <div>
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-white/70 text-sm">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Trust and Transparency */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-brand-navy text-white rounded-3xl p-8 sm:p-12 shadow-xl">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-mint">
              Safety & Accountability
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">
              Trust, transparency & clinical review
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-2">
              Sehat Pakistan is designed as an authoritative digital health source. Here is how we safeguard medical accuracy and patient privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-brand-teal flex items-center justify-center mb-3">
                <Stethoscope className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1.5">Clinically Reviewed</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every health article is reviewed by qualified Pakistani clinicians holding PMDC/PMC certifications.
              </p>
            </div>

            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-brand-teal flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1.5">DRAP & NIH Standards</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Medicines, adverse reactions, and dosages align with the Drug Regulatory Authority of Pakistan.
              </p>
            </div>

            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-brand-teal flex items-center justify-center mb-3">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1.5">Verified Providers</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Doctor listings undergo credentials check. Demonstration records are explicitly marked.
              </p>
            </div>

            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-brand-teal flex items-center justify-center mb-3">
                <HeartPulse className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1.5">Zero Data Selling</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your medical files and searches are never sold or shared with commercial advertising brokers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
