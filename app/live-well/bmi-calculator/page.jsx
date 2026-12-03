"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Info,
  RotateCcw,
  Scale,
} from "lucide-react";
import { calculateBmiResult, ADULT_CATEGORIES, CHILD_CATEGORIES } from "@/lib/bmi";

const categoryStyles = {
  blue: "border-blue-200 bg-blue-50 text-blue-800",
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  red: "border-red-200 bg-red-50 text-red-800",
};

export default function BmiCalculatorPage() {
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [heightUnit, setHeightUnit] = useState("cm");
  const [heightCm, setHeightCm] = useState("");
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const reset = () => {
    setAge("");
    setGender("");
    setHeightUnit("cm");
    setHeightCm("");
    setHeightFeet("");
    setHeightInches("");
    setWeightKg("");
    setResult(null);
    setError("");
  };

  const calculate = (event) => {
    event.preventDefault();
    const height = heightUnit === "cm"
      ? Number(heightCm)
      : (Number(heightFeet) * 12 + Number(heightInches)) * 2.54;

    try {
      const nextResult = calculateBmiResult({
        age: Number(age),
        gender,
        heightCm: height,
        weightKg: Number(weightKg),
      });
      setResult(nextResult);
      setError("");
    } catch (calculationError) {
      setResult(null);
      setError(calculationError.message);
    }
  };

  const isChildResult = result?.isChild;
  const showChildChart = isChildResult ?? (age !== "" && Number(age) >= 2 && Number(age) < 20);
  const categories = showChildChart ? CHILD_CATEGORIES : ADULT_CATEGORIES;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="transition-colors hover:text-brand-teal">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/live-well" className="transition-colors hover:text-brand-teal">Live Well</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-semibold text-brand-navy">BMI Calculator</span>
      </nav>

      <header className="space-y-4 rounded-3xl border border-brand-border bg-white p-6 shadow-xs sm:p-9">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-teal">
          <Scale className="h-4 w-4" />
          <span>Body Mass Index (BMI)</span>
        </div>
        <h1 className="text-3xl font-extrabold text-brand-navy sm:text-4xl">BMI Calculator</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-brand-muted sm:text-base">
          Enter your age, gender, height and weight for a BMI estimate. Adults are classified using standard adult BMI ranges. For ages 2–19, BMI is interpreted against CDC age- and gender-specific growth references.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="space-y-5 rounded-3xl border border-brand-border bg-white p-5 shadow-xs sm:p-7" aria-labelledby="calculator-heading">
          <div className="flex items-center justify-between gap-3 border-b border-brand-border pb-4">
            <h2 id="calculator-heading" className="text-lg font-bold text-brand-navy">Your measurements</h2>
            <div className="flex shrink-0 rounded-xl border border-brand-border bg-brand-bg p-1 text-xs" aria-label="Height unit">
              {[
                { value: "cm", label: "cm" },
                { value: "ft", label: "ft / in" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setHeightUnit(option.value)}
                  aria-pressed={heightUnit === option.value}
                  className={`rounded-lg px-3 py-1.5 font-bold transition-colors ${
                    heightUnit === option.value ? "bg-white text-brand-teal shadow-2xs" : "text-brand-muted"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={calculate} className="space-y-4">
            <div>
              <label htmlFor="bmi-age" className="mb-1 block text-sm font-semibold text-brand-navy">Age (years)</label>
              <input
                id="bmi-age"
                type="number"
                min="2"
                max="120"
                step="0.1"
                required
                value={age}
                onChange={(event) => setAge(event.target.value)}
                placeholder="e.g. 10 or 10.5"
                className="w-full rounded-xl border border-brand-border bg-brand-bg p-3 text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
              <p className="mt-1 text-xs text-brand-muted">For a child, enter age in years; for example, 10.5 is about 10 years and 6 months.</p>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-brand-navy">Gender / sex for pediatric chart</legend>
              <div className="grid grid-cols-2 gap-3">
                {["female", "male"].map((option) => (
                  <label
                    key={option}
                    className={`cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-bold capitalize transition-colors ${
                      gender === option
                        ? "border-brand-teal bg-brand-mint text-brand-teal-dark"
                        : "border-brand-border bg-brand-bg text-brand-navy hover:border-brand-teal"
                    }`}
                  >
                    <input
                      type="radio"
                      name="bmi-gender"
                      value={option}
                      required
                      checked={gender === option}
                      onChange={() => setGender(option)}
                      className="sr-only"
                    />
                    {option}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-brand-muted">CDC pediatric charts are sex-specific. If these charts are not appropriate, ask a healthcare professional to interpret growth.</p>
            </fieldset>

            {heightUnit === "cm" ? (
              <div>
                <label htmlFor="bmi-height-cm" className="mb-1 block text-sm font-semibold text-brand-navy">Height (cm)</label>
                <input
                  id="bmi-height-cm"
                  type="number"
                  min="50"
                  max="272"
                  step="0.1"
                  required
                  value={heightCm}
                  onChange={(event) => setHeightCm(event.target.value)}
                  placeholder="e.g. 170"
                  className="w-full rounded-xl border border-brand-border bg-brand-bg p-3 text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-teal"
                />
              </div>
            ) : (
              <fieldset>
                <legend className="mb-1 block text-sm font-semibold text-brand-navy">Height (feet and inches)</legend>
                <div className="grid grid-cols-2 gap-3">
                  <label className="relative">
                    <span className="sr-only">Feet</span>
                    <input
                      type="number"
                      min="1"
                      max="8"
                      step="1"
                      required
                      value={heightFeet}
                      onChange={(event) => setHeightFeet(event.target.value)}
                      placeholder="Feet"
                      className="w-full rounded-xl border border-brand-border bg-brand-bg p-3 pr-10 text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-teal"
                    />
                    <span className="absolute right-3 top-3 text-xs font-bold text-brand-muted">ft</span>
                  </label>
                  <label className="relative">
                    <span className="sr-only">Inches</span>
                    <input
                      type="number"
                      min="0"
                      max="11"
                      step="0.1"
                      required
                      value={heightInches}
                      onChange={(event) => setHeightInches(event.target.value)}
                      placeholder="Inches"
                      className="w-full rounded-xl border border-brand-border bg-brand-bg p-3 pr-10 text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-teal"
                    />
                    <span className="absolute right-3 top-3 text-xs font-bold text-brand-muted">in</span>
                  </label>
                </div>
              </fieldset>
            )}

            <div>
              <label htmlFor="bmi-weight" className="mb-1 block text-sm font-semibold text-brand-navy">Weight (kg)</label>
              <input
                id="bmi-weight"
                type="number"
                min="2"
                max="500"
                step="0.1"
                required
                value={weightKg}
                onChange={(event) => setWeightKg(event.target.value)}
                placeholder="e.g. 70"
                className="w-full rounded-xl border border-brand-border bg-brand-bg p-3 text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-[1fr_auto]">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-teal-dark"
              >
                <Scale className="h-4 w-4" />
                Calculate BMI
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-border bg-white px-5 py-3 text-sm font-bold text-brand-navy transition-colors hover:bg-brand-bg"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </form>
        </section>

        <div className="space-y-6">
          {result ? (
            <section aria-live="polite" className={`space-y-4 rounded-3xl border-2 p-6 shadow-sm ${categoryStyles[result.category.color]}`}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">Your BMI result</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-5xl font-extrabold text-brand-navy">{result.bmi.toFixed(1)}</span>
                  <span className="text-sm font-bold text-slate-600">kg/m²</span>
                </p>
                <p className="mt-2 text-lg font-extrabold text-brand-navy">{result.category.label}</p>
                {result.isChild && (
                  <p className="mt-1 text-sm font-semibold">
                    BMI-for-age: {result.percentile.toFixed(1)}th percentile
                  </p>
                )}
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                {result.isChild
                  ? `At age ${Number(age)} years, this BMI is interpreted using a CDC growth chart for the selected gender. The percentile compares BMI with children of the same age and gender.`
                  : "This is an adult BMI screening estimate. BMI is one measure of health and does not diagnose a medical condition or directly measure body fat."}
              </p>
              <p className="text-sm leading-relaxed text-slate-700">
                {result.isChild
                  ? "Children grow at different rates. Discuss growth patterns and any concerns with a pediatric healthcare professional; do not use adult BMI cutoffs for a child."
                  : "For general wellbeing, aim for balanced meals, regular activity, adequate sleep and routine healthcare. A clinician can interpret BMI alongside your overall health and personal circumstances."}
              </p>
            </section>
          ) : (
            <section className="rounded-3xl border border-brand-border bg-brand-bg p-6">
              <h2 className="text-lg font-bold text-brand-navy">How to read your result</h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                Your age determines which standard is used: adult BMI categories from age 20, and sex- and age-specific BMI percentiles from ages 2 through 19.
              </p>
            </section>
          )}

          <section className="space-y-4 rounded-3xl border border-brand-border bg-white p-5 shadow-xs sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-brand-navy">BMI category ranges</h2>
              <p className="mt-1 text-xs text-brand-muted">
                {showChildChart
                  ? "Children and teens (2–19): CDC BMI-for-age percentile categories."
                  : "Adults (20+): standard adult BMI categories. Enter age and calculate to see the applicable chart."}
              </p>
            </div>

            <div className="space-y-2" aria-label="BMI category chart">
              {categories.map((category) => (
                <div key={category.key} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm ${categoryStyles[category.color]}`}>
                  <span className="font-semibold">{category.label}</span>
                  <span className="text-right text-xs font-bold sm:text-sm">{category.range}</span>
                </div>
              ))}
            </div>

            {showChildChart && (
              <p className="text-xs leading-relaxed text-brand-muted">
                Pediatric thresholds: underweight &lt;5th percentile; healthy weight 5th to &lt;85th; overweight 85th to &lt;95th; obesity ≥95th percentile.
              </p>
            )}
          </section>

          <aside className="flex items-start gap-3 rounded-2xl border border-brand-border bg-white p-4 text-xs leading-relaxed text-brand-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
            <p>
              BMI is a screening measure, not a diagnosis. Pediatric percentiles use the{" "}
              <a href="https://www.cdc.gov/growthcharts/cdc-growth-charts.htm" target="_blank" rel="noreferrer" className="font-semibold text-brand-teal underline">
                CDC BMI-for-age growth reference
              </a>{" "}
              for ages 2–19; adult categories apply from age 20. Growth and health concerns should be discussed with a qualified healthcare professional.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
