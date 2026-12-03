import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLIC_SEARCH_PAGES, searchPublicPages } from "../lib/searchPages.js";

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../app");

test("public page search finds the BMI calculator and routes to its real page", () => {
  const [bmiPage] = searchPublicPages("BMI");
  assert.equal(bmiPage.id, "bmi-calculator");
  assert.equal(bmiPage.href, "/live-well/bmi-calculator");
});

test("public page search matches real site topics and common search terms", () => {
  assert.equal(searchPublicPages("pregnancy").some((page) => page.href === "/family-health/pregnancy"), true);
  assert.equal(searchPublicPages("first aid").some((page) => page.href === "/emergency/first-aid"), true);
  assert.equal(searchPublicPages("dentist").some((page) => page.href === "/services/dentists"), true);
  assert.equal(searchPublicPages("mental health").some((page) => page.href === "/services/mental-health"), true);
  assert.equal(searchPublicPages("immunization").some((page) => page.href === "/family-health/vaccinations"), true);
  assert.equal(searchPublicPages("HbA1c").some((page) => page.href === "/health/tests-and-treatments/hba1c-fasting-blood-sugar"), true);
});

test("every indexed page resolves to a real public app route", () => {
  for (const page of PUBLIC_SEARCH_PAGES) {
    const routePath = page.href === "/" ? "page.jsx" : `${page.href.slice(1)}/page.jsx`;
    const dynamicRoutePath = page.href === "/" ? null : path.join(path.dirname(path.dirname(routePath)), "[slug]", "page.jsx");
    const hasPage = existsSync(path.join(appDirectory, routePath)) ||
      (dynamicRoutePath && existsSync(path.join(appDirectory, dynamicRoutePath)));
    assert.equal(hasPage, true, `${page.href} should exist`);
  }
});

test("private account and administration pages are not exposed in public search", () => {
  const indexedRoutes = PUBLIC_SEARCH_PAGES.map((page) => page.href);
  assert.equal(indexedRoutes.some((href) => href.startsWith("/admin")), false);
  assert.equal(indexedRoutes.some((href) => href.startsWith("/login")), false);
  assert.equal(indexedRoutes.some((href) => href.startsWith("/register")), false);
  assert.equal(indexedRoutes.some((href) => href.startsWith("/my-account")), false);
  assert.equal(indexedRoutes.some((href) => href.startsWith("/provider-dashboard")), false);
});
