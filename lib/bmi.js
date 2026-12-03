import referenceRows from "./data/cdc-bmi-for-age-lms.js";

const ADULT_CATEGORIES = [
  { key: "underweight", label: "Underweight", range: "Below 18.5", color: "blue" },
  { key: "healthy", label: "Healthy Weight", range: "18.5–24.9", color: "green" },
  { key: "overweight", label: "Overweight", range: "25.0–29.9", color: "amber" },
  { key: "obesity", label: "Obesity", range: "30.0 or above", color: "red" },
];

const CHILD_CATEGORIES = [
  { key: "underweight", label: "Underweight", range: "Below the 5th percentile", color: "blue" },
  { key: "healthy", label: "Healthy Weight", range: "5th to below the 85th percentile", color: "green" },
  { key: "overweight", label: "Overweight", range: "85th to below the 95th percentile", color: "amber" },
  { key: "obesity", label: "Obesity", range: "95th percentile or above", color: "red" },
];

function getLms(sex, ageMonths) {
  const rows = referenceRows.filter((row) => row.sex === sex);
  let lower = null;
  let upper = null;

  for (const row of rows) {
    if (row.ageMonths <= ageMonths && (!lower || row.ageMonths > lower.ageMonths)) lower = row;
    if (row.ageMonths >= ageMonths && (!upper || row.ageMonths < upper.ageMonths)) upper = row;
  }
  if (!lower || !upper) throw new RangeError("Age is outside the available pediatric growth reference.");
  if (lower.ageMonths === upper.ageMonths) return lower;

  const fraction = (ageMonths - lower.ageMonths) / (upper.ageMonths - lower.ageMonths);
  return {
    L: lower.L + (upper.L - lower.L) * fraction,
    M: lower.M + (upper.M - lower.M) * fraction,
    S: lower.S + (upper.S - lower.S) * fraction,
  };
}

function normalCdf(z) {
  const absoluteZ = Math.abs(z);
  const t = 1 / (1 + 0.2316419 * absoluteZ);
  const density = 0.3989422804014327 * Math.exp(-0.5 * absoluteZ * absoluteZ);
  const tail = density * t * (
    0.319381530 +
    t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))
  );
  return z >= 0 ? 1 - tail : tail;
}

export function getPediatricBmiPercentile(bmi, ageYears, gender) {
  const sex = gender === "male" ? 1 : gender === "female" ? 2 : null;
  if (!sex || !Number.isFinite(bmi) || bmi <= 0 || !Number.isFinite(ageYears) || ageYears < 2 || ageYears >= 20) {
    throw new RangeError("A valid BMI, age from 2 to under 20, and gender are required.");
  }

  const { L, M, S } = getLms(sex, ageYears * 12);
  const z = Math.abs(L) < 1e-8
    ? Math.log(bmi / M) / S
    : (Math.pow(bmi / M, L) - 1) / (L * S);
  return Math.min(99.9, Math.max(0.1, normalCdf(z) * 100));
}

export function calculateBmiResult({ age, gender, heightCm, weightKg }) {
  const numericValues = [age, heightCm, weightKg];
  if (numericValues.some((value) => !Number.isFinite(value))) {
    throw new RangeError("Enter a valid age, height, and weight.");
  }
  if (age < 2 || age > 120) throw new RangeError("Age must be between 2 and 120 years.");
  if (gender !== "male" && gender !== "female") throw new RangeError("Select a gender to calculate BMI.");
  if (heightCm < 50 || heightCm > 272) throw new RangeError("Enter a realistic height between 50 and 272 cm.");
  if (weightKg < 2 || weightKg > 500) throw new RangeError("Enter a realistic weight between 2 and 500 kg.");

  const bmi = weightKg / ((heightCm / 100) ** 2);
  const isChild = age < 20;
  const percentile = isChild ? getPediatricBmiPercentile(bmi, age, gender) : null;
  const categories = isChild ? CHILD_CATEGORIES : ADULT_CATEGORIES;
  const category = isChild
    ? categories[percentile < 5 ? 0 : percentile < 85 ? 1 : percentile < 95 ? 2 : 3]
    : categories[bmi < 18.5 ? 0 : bmi < 25 ? 1 : bmi < 30 ? 2 : 3];

  return {
    bmi,
    percentile,
    isChild,
    category,
  };
}

export { ADULT_CATEGORIES, CHILD_CATEGORIES };
