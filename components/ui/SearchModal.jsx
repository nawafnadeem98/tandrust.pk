"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, X, Loader2, FileText, Pill, Stethoscope, Building2, Activity, ArrowRight, Scale } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

function highlight(text, q) {
  const needle = q.trim().toLowerCase();
  const i = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (i < 0) return text;
  return (<>{text.slice(0, i)}<mark className="bg-yellow-200 text-inherit rounded px-0.5">{text.slice(i, i + needle.length)}</mark>{text.slice(i + needle.length)}</>);
}

export default function SearchModal({ isOpen, onClose, city = "All Punjab" }) {
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const { isUrdu } = useLanguage();
  const router = useRouter();
  const barRef = useRef(null);
  const [active, setActive] = useState(-1);
  const [showSugg, setShowSugg] = useState(true);

  const sugg = useMemo(() => {
    if (!results?.results) return [];
    const groups = [
      ["conditions", "Condition", (item) => `/health/conditions/${item.slug}`, (item) => item.name],
      ["medicines", "Medicine", (item) => `/medicines/${item.slug}`, (item) => item.name],
      ["symptoms", "Symptom", (item) => `/health/symptoms/${item.slug}`, (item) => item.name],
      ["providers", "Doctor", (item) => `/services/${item.slug}`, (item) => `${item.title} ${item.fullName}`],
      ["facilities", "Facility", (item) => `/services/facilities/${item.slug}`, (item) => item.name],
      ["articles", "Article", (item) => item.category === "NEWS" ? `/health-news/${item.slug}` : `/live-well/${item.slug}`, (item) => item.title],
      ["treatments", "Test or treatment", (item) => `/health/tests-and-treatments/${item.slug}`, (item) => item.name],
      ["vaccinations", "Vaccination", () => "/family-health/vaccinations", (item) => item.title],
      ["pages", "Site page", (item) => item.href, (item) => item.title],
    ];
    const kinds = isUrdu
      ? { Condition: "بیماری", Medicine: "دوا", Symptom: "علامت", Doctor: "ڈاکٹر", Facility: "طبی سہولت", Article: "مضمون", "Test or treatment": "ٹیسٹ یا علاج", Vaccination: "ویکسینیشن", "Site page": "ویب سائٹ صفحہ" }
      : {};
    return groups.flatMap(([key, kind, href, label]) =>
      (results.results[key] || []).slice(0, 4).map((item) => ({
        key: `${key}-${item.id}`,
        kind: kinds[kind] || kind,
        href: href(item),
        label: label(item),
      }))
    ).slice(0, 8);
  }, [isUrdu, results]);

  const pick = (suggestion) => {
    setShowSugg(false);
    setActive(-1);
    onClose();
    router.push(suggestion.href);
  };
  const onKey = (e) => {
    if (e.key === "ArrowDown" && showSugg && sugg.length) {
      e.preventDefault();
      setActive((current) => (current + 1) % sugg.length);
    } else if (e.key === "ArrowUp" && showSugg && sugg.length) {
      e.preventDefault();
      setActive((current) => (current <= 0 ? sugg.length - 1 : current - 1));
    } else if (e.key === "Enter" && active >= 0 && sugg[active]) {
      e.preventDefault();
      pick(sugg[active]);
    } else if (e.key === "Enter") {
      e.preventDefault();
      setShowSugg(false);
    }
  };
  useEffect(() => {
    const away = (e) => { if (barRef.current && !barRef.current.contains(e.target)) setShowSugg(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      setQuery("");
      setResults(null);
      setError("");
      setLoading(false);
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setResults(null);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();
    setResults(null);
    setError("");
    setLoading(false);
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const selectedCity = city && city !== "All Punjab" ? `&city=${encodeURIComponent(city)}` : "";
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}&type=${activeTab}${selectedCity}`, {
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!res.ok) throw new Error(data?.error || "Search is temporarily unavailable.");
        if (!data) throw new Error("Search is temporarily unavailable.");
        setResults(data);
      } catch (searchError) {
        if (!controller.signal.aborted && searchError.name !== "AbortError") {
          setResults(null);
          setError(searchError.message === "Failed to fetch"
            ? "Search is temporarily unavailable. Please try again."
            : searchError.message || "Search is temporarily unavailable.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, activeTab, city]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm p-2 sm:p-6 md:p-20 flex justify-center">
      <div
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-brand-border overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-label="Global Health Search"
      >
        {/* Search Input Bar */}
        <form ref={barRef} onSubmit={(event) => { event.preventDefault(); setShowSugg(false); setActive(-1); }}
          className="relative flex items-center border-b border-brand-border px-2 sm:px-4 py-3 bg-brand-bg/50">
          <button type="submit" className="flex-shrink-0 p-1 text-brand-muted hover:text-brand-teal" aria-label={isUrdu ? "تلاش کریں" : "Search"}>
            <Search className="w-5 h-5" />
          </button>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              const nextQuery = e.target.value;
              setQuery(nextQuery);
              setShowSugg(Boolean(nextQuery.trim()));
              setActive(-1);
            }}
            onFocus={() => setShowSugg(true)}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded={showSugg && query.trim().length > 0}
            aria-autocomplete="list"
            autoComplete="off"
            aria-label={isUrdu ? "تندروست پر تلاش کریں" : "Search Tandrust.pk"}
            placeholder={isUrdu ? "تلاش کریں..." : "Search Tandrust.pk..."}
            className="w-full min-w-0 flex-1 bg-transparent px-2 sm:px-3 py-2 text-brand-text placeholder-brand-muted text-base focus:outline-none"
          />
          {loading && <Loader2 className="w-5 h-5 text-brand-teal animate-spin flex-shrink-0" />}
          {query && (
            <button type="button" onClick={() => { setQuery(""); setResults(null); setActive(-1); inputRef.current && inputRef.current.focus(); }}
              className="flex-shrink-0 px-1 sm:px-2 py-1 ml-1 sm:ml-2 text-xs font-semibold text-brand-muted hover:text-brand-text rounded-lg hover:bg-slate-200/80" aria-label={isUrdu ? "تلاش کا متن صاف کریں" : "Clear search text"}>
              <span className="hidden sm:inline">{isUrdu ? "صاف کریں" : "Clear"}</span>
              <X className="w-4 h-4 sm:hidden" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-shrink-0 p-1.5 ml-1 sm:ml-2 hover:bg-slate-200/80 rounded-lg text-brand-muted hover:text-brand-text transition-colors"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        {/* Live suggestions */}
        {showSugg && query.trim().length > 0 && (
          <div role="listbox" dir={isUrdu ? "rtl" : "ltr"} className="border-b border-brand-border bg-white max-h-72 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-3 text-sm text-brand-muted">{isUrdu ? "تلاش جاری ہے..." : "Searching database records..."}</p>
            ) : error ? (
              <p className="px-4 py-3 text-sm text-red-700">{error}</p>
            ) : sugg.length === 0 ? (
              <p className="px-4 py-3 text-sm text-brand-muted">
                {results ? (isUrdu ? "کوئی تجویز نہیں ملی" : "No matching records found") : (isUrdu ? "تلاش جاری ہے..." : "Searching database records...")}
              </p>
            ) : (
              sugg.map((s, i) => (
                <button key={s.key} type="button" role="option" aria-selected={i === active}
                  onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={() => pick(s)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-start text-sm transition-colors ${i === active ? "bg-brand-mint" : "hover:bg-brand-mint/60"}`}>
                  <span className="text-brand-navy font-medium">{highlight(s.label, query)}</span>
                  <span className="text-[11px] text-brand-muted flex-shrink-0">{s.kind}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-brand-border bg-white overflow-x-auto text-xs font-medium">
          {[
            { id: "all", label: isUrdu ? "تمام نتائج" : "All Results" },
            { id: "conditions", label: isUrdu ? "بیماریاں" : "Conditions" },
            { id: "medicines", label: isUrdu ? "ادویات" : "Medicines" },
            { id: "symptoms", label: isUrdu ? "علامات" : "Symptoms" },
            { id: "providers", label: isUrdu ? "ڈاکٹرز" : "Doctors" },
            { id: "facilities", label: isUrdu ? "ہسپتال و خدمات" : "Hospitals & Services" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-brand-teal text-white shadow-sm font-semibold"
                  : "bg-slate-100 text-brand-muted hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Results Display */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {!query && (
            <div className="py-8 text-center text-brand-muted">
              <Search className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium">
                {isUrdu ? "تلاش کے لیے کوئی لفظ درج کریں" : "Search real doctors, hospitals, services, and health records"}
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="py-8 text-center text-sm text-red-700">{error}</div>
          )}

          {loading && query && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-brand-muted">
              <Loader2 className="w-4 h-4 animate-spin text-brand-teal" />
              <span>{isUrdu ? "تلاش جاری ہے..." : "Searching..."}</span>
            </div>
          )}

          {query && results && results.total === 0 && !loading && (
            <div className="py-12 text-center text-brand-muted">
              <p className="text-base font-semibold text-brand-navy">
                {isUrdu ? "کوئی نتیجہ نہیں ملا" : `No results found for "${query}"`}
              </p>
              <p className="text-sm mt-1">
                {isUrdu ? "ہجے چیک کریں یا دوسرا لفظ تلاش کریں" : "Please check your spelling or try searching for another symptom, condition, or medicine."}
              </p>
            </div>
          )}

          {results && !error && (
            <div className="space-y-5">
              {/* Conditions */}
              {results.results.conditions.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-brand-teal" />
                    <span>{isUrdu ? "بیماریاں (Conditions)" : "Health Conditions"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.conditions.map((item) => (
                      <Link
                        key={item.id}
                        href={`/health/conditions/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-brand-mint/60 transition-colors border border-transparent hover:border-brand-teal/20"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-brand-teal transition-colors">
                            {item.name}
                          </p>
                          <p className="text-xs text-brand-muted line-clamp-1">{item.overview}</p>
                        </div>
                        <span className="text-xs text-brand-teal font-medium flex items-center gap-1 flex-shrink-0 ml-3">
                          {item.category}
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Medicines */}
              {results.results.medicines.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5 text-brand-blue" />
                    <span>{isUrdu ? "ادویات (Medicines)" : "Medicines"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.medicines.map((item) => (
                      <Link
                        key={item.id}
                        href={`/medicines/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-brand-pale-blue/60 transition-colors border border-transparent hover:border-brand-blue/20"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-brand-blue transition-colors">
                            {item.name} <span className="text-xs font-normal text-brand-muted">({item.genericName})</span>
                          </p>
                          <p className="text-xs text-brand-muted">Common brands: {item.brandNames}</p>
                        </div>
                        <span className="text-xs text-brand-blue font-medium flex items-center gap-1 flex-shrink-0 ml-3">
                          {item.category}
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Symptoms */}
              {results.results.symptoms.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-amber-600" />
                    <span>{isUrdu ? "علامات (Symptoms)" : "Symptoms"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.symptoms.map((item) => (
                      <Link
                        key={item.id}
                        href={`/health/symptoms/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-amber-50/70 transition-colors border border-transparent hover:border-amber-200"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-amber-800 transition-colors">
                            {item.name}
                          </p>
                          <p className="text-xs text-brand-muted line-clamp-1">{item.description}</p>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          item.urgencyLevel === "EMERGENCY" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                        }`}>
                          {item.urgencyLevel}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Doctors / Providers */}
              {results.results.providers.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isUrdu ? "معالجین (Doctors)" : "Verified Doctors"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.providers.map((item) => (
                      <Link
                        key={item.id}
                        href={`/services/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-emerald-50 transition-colors border border-transparent hover:border-emerald-200"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-emerald-700 transition-colors">
                            {item.title} {item.fullName}
                          </p>
                          <p className="text-xs text-brand-muted">{item.specialty} • {item.city}</p>
                        </div>
                        <span className="text-xs font-semibold text-brand-teal">
                          PKR {item.consultationFee}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Hospitals & Facilities */}
              {results.results.facilities.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{isUrdu ? "ہسپتال و لیبز (Facilities)" : "Hospitals & Diagnostics"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.facilities.map((item) => (
                      <Link
                        key={item.id}
                        href={`/services/facilities/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-indigo-50 transition-colors border border-transparent hover:border-indigo-200"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-indigo-700 transition-colors">
                            {item.name}
                          </p>
                          <p className="text-xs text-brand-muted">{item.type} • {item.area}, {item.city}</p>
                        </div>
                        <span className="text-xs text-brand-muted">{item.phone}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Health Articles */}
              {results.results.articles.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-brand-teal" />
                    <span>{isUrdu ? "طبی مضامین (Articles)" : "Articles & Guides"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.articles.map((item) => (
                      <Link
                        key={item.id}
                        href={item.category === "NEWS" ? `/health-news/${item.slug}` : `/live-well/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between p-2.5 rounded-xl hover:bg-brand-mint/60 transition-colors border border-transparent hover:border-brand-teal/20"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy group-hover:text-brand-teal transition-colors">
                            {item.title}
                          </p>
                          <p className="text-xs text-brand-muted line-clamp-1">{item.summary}</p>
                        </div>
                        <span className="text-xs text-brand-muted flex-shrink-0 ml-3">
                          {item.readTime} min read
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.results.treatments?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-brand-teal" />
                    <span>{isUrdu ? "ٹیسٹ اور علاج" : "Tests & Treatments"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.treatments.map((item) => (
                      <Link
                        key={item.id}
                        href={`/health/tests-and-treatments/${item.slug}`}
                        onClick={onClose}
                        className="group flex items-start justify-between rounded-xl border border-transparent p-2.5 transition-colors hover:border-brand-teal/20 hover:bg-brand-mint/60"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy transition-colors group-hover:text-brand-teal">{item.name}</p>
                          <p className="text-xs text-brand-muted">{item.category} · {item.description}</p>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-brand-teal" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results.vaccinations?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{isUrdu ? "ویکسینیشن اور ای پی آئی شیڈول" : "Vaccinations & EPI Schedule"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.vaccinations.map((item) => (
                      <Link
                        key={item.id}
                        href="/family-health/vaccinations"
                        onClick={onClose}
                        className="group flex items-start justify-between rounded-xl border border-transparent p-2.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy transition-colors group-hover:text-emerald-800">{item.title}</p>
                          <p className="text-xs text-brand-muted">{item.targetAgeGroup} · Protects against {item.diseasePrevented}</p>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {results.results.pages?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-brand-teal" />
                    <span>{isUrdu ? "مزید صفحات اور صحت کے ٹولز" : "More Pages & Health Tools"}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.results.pages.map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={onClose}
                        className="group flex items-start justify-between rounded-xl border border-transparent p-2.5 transition-colors hover:border-brand-teal/20 hover:bg-brand-mint/60"
                      >
                        <div>
                          <p className="font-semibold text-brand-navy transition-colors group-hover:text-brand-teal">{item.title}</p>
                          <p className="text-xs text-brand-muted">{item.description}</p>
                        </div>
                        <span className="ml-3 shrink-0 rounded-md bg-brand-mint px-2 py-1 text-[10px] font-semibold text-brand-teal-dark">{item.category}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info in modal */}
        <div className="px-4 py-2.5 bg-brand-bg/80 border-t border-brand-border text-xs text-brand-muted flex items-center justify-between">
          <span>Press <kbd className="px-1.5 py-0.5 bg-white border border-brand-border rounded text-[11px] font-mono">ESC</kbd> to close</span>
          <span>tandrust.pk Search Index</span>
        </div>
      </div>
    </div>
  );
}
