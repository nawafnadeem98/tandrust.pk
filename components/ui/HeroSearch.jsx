"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Loader2,
  Activity,
  Pill,
  Stethoscope,
  Building2,
  FileText,
  ArrowRight,
} from "lucide-react";

export default function HeroSearch() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced live fetch
  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setResults(null);
      setLoading(false);
      setError("");
      return;
    }

    setResults(null);
    setError("");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmedQuery)}&type=${selectedCategory}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) throw new Error(data.error || "Search is temporarily unavailable.");
        setResults(data);
        setIsOpen(true);
      } catch (err) {
        if (!controller.signal.aborted && err.name !== "AbortError") {
          setResults(null);
          setError(err.message || "Search is temporarily unavailable.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedCategory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
  };

  const categories = [
    { id: "all", label: "All Topics" },
    { id: "conditions", label: "Conditions" },
    { id: "symptoms", label: "Symptoms" },
    { id: "medicines", label: "Medicines (DRAP)" },
    { id: "providers", label: "Doctors & Specialists" },
    { id: "facilities", label: "Hospitals & Services" },
  ];

  const totalResults = results?.total || 0;

  return (
    <div ref={dropdownRef} className="relative w-full min-w-0 max-w-2xl space-y-2">
      {/* Category selector pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1 rounded-full font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat.id
                ? "bg-brand-teal text-white shadow-xs"
                : "bg-white/80 text-brand-navy hover:bg-white border border-brand-border/60"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Search Input Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-2 rounded-2xl shadow-lg border border-brand-border/80 flex items-center gap-2 transition-all focus-within:ring-2 focus-within:ring-brand-teal"
      >
        <div className="flex min-w-0 flex-1 items-center pl-2">
          <button type="submit" className="mr-2.5 flex-shrink-0 text-brand-teal hover:text-brand-teal-dark" aria-label="Search">
            <Search className="w-5 h-5" />
          </button>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={
              selectedCategory === "providers"
                ? "Search verified doctors by name, specialty, or city"
                : selectedCategory === "facilities"
                ? "Search hospitals and services by name or city"
                : "Search Tandrust.pk"
            }
            onFocus={() => {
              if (query.trim()) setIsOpen(true);
            }}
            placeholder="Search Tandrust.pk..."
            className="w-full min-w-0 flex-1 bg-transparent text-sm text-brand-text placeholder-brand-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults(null);
                setIsOpen(false);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="flex-shrink-0 px-3 sm:px-5 py-2.5 bg-brand-teal hover:bg-brand-teal-dark text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-colors flex items-center gap-1.5"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Search</span>}
        </button>
      </form>

      {/* Autocomplete Dropdown Preview */}
      {isOpen &&
        (loading || error || results) &&
        (
        <div
          className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-brand-border py-3 px-4 z-50 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150 space-y-4"
        >
          {loading && !results && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-brand-muted">
              <Loader2 className="w-4 h-4 animate-spin text-brand-teal" />
              <span>Searching Tandrust.pk records...</span>
            </div>
          )}
          {error && (
            <p role="alert" className="py-4 text-center text-sm text-red-700">{error}</p>
          )}
          {results && (
            <>
          <div className="flex items-center justify-between border-b border-brand-border pb-2 text-xs">
            <span className="font-bold text-brand-navy">
              Found {totalResults} result{totalResults === 1 ? "" : "s"}
            </span>
            <span className="text-brand-muted text-[11px]">Click any item to view details</span>
          </div>

          {totalResults === 0 ? (
            <div className="py-6 text-center text-xs text-brand-muted">
              No results found for &quot;{query}&quot;. Try another name, specialty, service, or city.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {/* Conditions */}
              {results.results?.conditions?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-teal mb-1.5 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>Health Conditions</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.conditions.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href={`/health/conditions/${item.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-brand-mint/60 flex items-center justify-between text-brand-navy group transition-colors"
                      >
                        <div>
                          <p className="font-bold group-hover:text-brand-teal">{item.name}</p>
                          <p className="text-[11px] text-brand-muted line-clamp-1">{item.overview}</p>
                        </div>
                        <span className="text-[10px] font-bold text-brand-teal bg-white px-2 py-0.5 rounded-md border border-brand-teal/20 ml-2">
                          {item.category}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Medicines */}
              {results.results?.medicines?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-blue mb-1.5 flex items-center gap-1">
                    <Pill className="w-3.5 h-3.5" />
                    <span>Medicines (DRAP Registered)</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.medicines.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href={`/medicines/${item.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-brand-pale-blue/60 flex items-center justify-between text-brand-navy group transition-colors"
                      >
                        <div>
                          <p className="font-bold group-hover:text-brand-blue">
                            {item.name} <span className="font-normal text-slate-500">({item.genericName})</span>
                          </p>
                          <p className="text-[11px] text-brand-muted">Brands: {item.brandNames}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-brand-blue group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Doctors */}
              {results.results?.providers?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5 flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Doctors & Consultants</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.providers.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href={`/services/${item.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-emerald-50 flex items-center justify-between text-brand-navy group transition-colors"
                      >
                        <div>
                          <p className="font-bold group-hover:text-emerald-700">
                            {item.title} {item.fullName}
                          </p>
                          <p className="text-[11px] text-brand-muted">{item.specialty} • {item.city}</p>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                          PKR {item.consultationFee}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.facilities?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-1.5 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Hospitals & Medical Services</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.facilities.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href={`/services/facilities/${item.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-indigo-50 flex items-center justify-between text-brand-navy group transition-colors"
                      >
                        <div>
                          <p className="font-bold group-hover:text-indigo-700">{item.name}</p>
                          <p className="text-[11px] text-brand-muted">{item.type.replaceAll("_", " ")} • {item.area}, {item.city}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-700 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.symptoms?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1.5 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>Symptoms</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.symptoms.slice(0, 3).map((item) => (
                      <Link key={item.id} href={`/health/symptoms/${item.slug}`} onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-amber-50 flex items-center justify-between text-brand-navy group">
                        <span className="font-bold group-hover:text-amber-700">{item.name}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.articles?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-teal mb-1.5 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Articles & Guides</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.articles.slice(0, 3).map((item) => (
                      <Link key={item.id} href={item.category === "NEWS" ? `/health-news/${item.slug}` : `/live-well/${item.slug}`} onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-brand-mint/60 flex items-center justify-between text-brand-navy group">
                        <span className="font-bold group-hover:text-brand-teal">{item.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-brand-teal" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.treatments?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-blue mb-1.5 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>Tests & Treatments</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.treatments.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href={`/health/tests-and-treatments/${item.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-brand-mint/60 flex items-center justify-between text-brand-navy group"
                      >
                        <span>
                          <span className="block font-bold group-hover:text-brand-blue">{item.name}</span>
                          <span className="text-[11px] text-brand-muted">{item.category}</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-brand-blue" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.vaccinations?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>Vaccinations & EPI Schedule</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.vaccinations.slice(0, 3).map((item) => (
                      <Link
                        key={item.id}
                        href="/family-health/vaccinations"
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-emerald-50 flex items-center justify-between text-brand-navy group"
                      >
                        <span>
                          <span className="block font-bold group-hover:text-emerald-700">{item.title}</span>
                          <span className="text-[11px] text-brand-muted">{item.targetAgeGroup} · Protects against {item.diseasePrevented}</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-700" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results?.pages?.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-teal mb-1.5 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>More on Tandrust.pk</span>
                  </div>
                  <div className="space-y-1">
                    {results.results.pages.slice(0, 6).map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-xl hover:bg-brand-mint/60 flex items-center justify-between text-brand-navy group"
                      >
                        <span>
                          <span className="block font-bold group-hover:text-brand-teal">{item.title}</span>
                          <span className="text-[11px] text-brand-muted">{item.description}</span>
                        </span>
                        <span className="ml-2 shrink-0 rounded-md border border-brand-teal/20 bg-white px-2 py-0.5 text-[10px] font-bold text-brand-teal">{item.category}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-brand-border text-[11px] text-brand-muted">
            Results from Tandrust.pk records
          </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
