import test from "node:test";
import assert from "node:assert/strict";
import { calculateBmiResult, getPediatricBmiPercentile } from "../lib/bmi.js";
import referenceRows from "../lib/data/cdc-bmi-for-age-lms.js";

test("adult BMI uses standard adult classification thresholds", () => {
  const adult = calculateBmiResult({ age: 30, gender: "female", heightCm: 170, weightKg: 70 });
  assert.ok(Math.abs(adult.bmi - 24.2215) < 0.001);
  assert.equal(calculateBmiResult({ age: 20, gender: "female", heightCm: 100, weightKg: 18.49 }).category.key, "underweight");
  assert.equal(calculateBmiResult({ age: 20, gender: "male", heightCm: 100, weightKg: 18.5 }).category.key, "healthy");
  assert.equal(calculateBmiResult({ age: 35, gender: "female", heightCm: 100, weightKg: 25 }).category.key, "overweight");
  assert.equal(calculateBmiResult({ age: 64, gender: "male", heightCm: 100, weightKg: 30 }).category.key, "obesity");
});

test("pediatric BMI categories follow the CDC 5th, 85th, and 95th percentile cutoffs", () => {
  const chartRow = referenceRows.find((row) => row.sex === 1 && row.ageMonths >= 120);
  const bmiAtZScore = (zScore) => chartRow.M * (
    Math.abs(chartRow.L) < 1e-8
      ? Math.exp(chartRow.S * zScore)
      : (1 + chartRow.L * chartRow.S * zScore) ** (1 / chartRow.L)
  );
  const resultAt = (zScore) => calculateBmiResult({
    age: chartRow.ageMonths / 12,
    gender: "male",
    heightCm: 100,
    weightKg: bmiAtZScore(zScore),
  });

  assert.equal(resultAt(-1.65).category.key, "underweight");
  assert.equal(resultAt(0).category.key, "healthy");
  assert.equal(resultAt(1.3).category.key, "overweight");
  assert.equal(resultAt(2).category.key, "obesity");
});

test("pediatric BMI uses the sex- and age-specific CDC LMS percentile", () => {
  const male = calculateBmiResult({ age: 10, gender: "male", heightCm: 140, weightKg: 35 });
  const female = calculateBmiResult({ age: 10, gender: "female", heightCm: 140, weightKg: 35 });
  assert.equal(male.isChild, true);
  assert.equal(female.isChild, true);
  assert.ok(male.percentile >= 0.1 && male.percentile <= 99.9);
  assert.ok(female.percentile >= 0.1 && female.percentile <= 99.9);
  assert.notEqual(male.percentile, female.percentile);
});

test("CDC median BMI maps to approximately the 50th percentile at chart ages", () => {
  for (const sex of ["male", "female"]) {
    for (const age of [2, 5, 10, 15, 19.5]) {
      const sexCode = sex === "male" ? 1 : 2;
      const ageMonths = age * 12;
      const nearest = referenceRows
        .filter((row) => row.sex === sexCode)
        .reduce((current, row) => Math.abs(row.ageMonths - ageMonths) < Math.abs(current.ageMonths - ageMonths) ? row : current);
      assert.ok(Math.abs(getPediatricBmiPercentile(nearest.M, nearest.ageMonths / 12, sex) - 50) < 0.1);
    }
  }
});

test("adult results begin at age 20 and age, gender, height, and weight are validated", () => {
  assert.equal(calculateBmiResult({ age: 19.9, gender: "male", heightCm: 170, weightKg: 60 }).isChild, true);
  assert.equal(calculateBmiResult({ age: 20, gender: "male", heightCm: 170, weightKg: 60 }).isChild, false);
  assert.throws(() => calculateBmiResult({ age: 1.9, gender: "male", heightCm: 170, weightKg: 60 }), /Age/);
  assert.throws(() => calculateBmiResult({ age: 30, gender: "", heightCm: 170, weightKg: 60 }), /gender/);
  assert.throws(() => calculateBmiResult({ age: 30, gender: "female", heightCm: 0, weightKg: 60 }), /height/i);
});
