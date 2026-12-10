"use client";

import { useEffect } from "react";
import { lookupCurated } from "@/lib/urduDictionary";

const KEYS = ["tp-ur-cache-v3", "tp-ur-cache-v2", "tp-ur-cache-v1"];
const SKIP = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "NOSCRIPT", "SVG", "INPUT"]);
const norm = (s) => s.replace(/\s+/g, " ").trim();
const needs = (s) =>
  /[A-Za-z]{2,}/.test(s) && !/[\u0600-\u06FF]/.test(s) && !/^(https?:|www\.|\S+@\S+$)/i.test(s) &&
  s.length <= 400;

export default function UrduTranslator() {
  useEffect(() => {
    let cache = {};
    try {
      KEYS.forEach((key) => {
        const stored = JSON.parse(localStorage.getItem(key) || "{}");
        cache = { ...cache, ...stored };
      });
      localStorage.setItem(KEYS[0], JSON.stringify(cache));
    } catch (error) {
      cache = {};
    }

    const originals = new WeakMap();
    const isUrdu = () => document.documentElement.lang === "ur";

    const walk = (callback) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          const parent = node.parentElement;
          if (!parent || SKIP.has(parent.tagName.toUpperCase()) || parent.closest('[translate="no"],.notranslate')) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      let node;
      while ((node = walker.nextNode())) callback(node);
    };

    const lookup = (english) => lookupCurated(english) || cache[english];

    const pending = new Map();
    let fetchTimer = null;
    const queueApiTranslation = (english) => {
      if (pending.has(english) || cache[english]) return;
      pending.set(english, true);
      clearTimeout(fetchTimer);
      fetchTimer = setTimeout(async () => {
        const texts = Array.from(pending.keys()).slice(0, 30);
        texts.forEach((text) => pending.delete(text));
        try {
          const response = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ texts }),
          });
          if (!response.ok) return;
          const data = await response.json();
          if (!Array.isArray(data.translations)) return;
          texts.forEach((text, index) => {
            const urdu = data.translations[index];
            if (typeof urdu === "string" && urdu.trim()) cache[text] = urdu;
          });
          localStorage.setItem(KEYS[0], JSON.stringify(cache));
          if (isUrdu()) apply();
        } catch (_) {
          // Keep English text visible if translation service is unavailable.
        }
      }, 120);
    };

    const apply = () => {
      if (!isUrdu()) return;

      walk((node) => {
        const record = originals.get(node);
        if (record && node.nodeValue === record.urdu) return;

        const raw = node.nodeValue;
        const english = norm(raw);
        if (!needs(english)) return;

        const urdu = lookup(english);
        if (!urdu) {
          queueApiTranslation(english);
          return;
        }

        const leading = raw.match(/^\s*/)?.[0] || "";
        const trailing = raw.match(/\s*$/)?.[0] || "";
        originals.set(node, { english: raw, urdu: leading + urdu + trailing });
        node.nodeValue = leading + urdu + trailing;
      });

      document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach((element) => {
        const original = element.getAttribute("data-en-ph") || element.getAttribute("placeholder");
        if (!original || !needs(norm(original))) return;
        const urdu = lookup(norm(original));
        if (!urdu) return;
        element.setAttribute("data-en-ph", original);
        element.setAttribute("placeholder", urdu);
      });
    };

    const restore = () => {
      walk((node) => {
        const record = originals.get(node);
        if (record && node.nodeValue === record.urdu) node.nodeValue = record.english;
        originals.delete(node);
      });

      document.querySelectorAll("[data-en-ph]").forEach((element) => {
        element.setAttribute("placeholder", element.getAttribute("data-en-ph") || "");
        element.removeAttribute("data-en-ph");
      });
    };

    let routeTimer = null;
    const onRouteChange = () => {
      clearTimeout(routeTimer);
      routeTimer = setTimeout(() => {
        if (isUrdu()) apply();
      }, 80);
    };

    const languageObserver = new MutationObserver(() => {
      if (isUrdu()) apply();
      else restore();
    });
    languageObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang", "dir"],
    });

    const onExplicitLanguageChange = (event) => {
      const lang = event.detail?.lang;
      if (lang === "en") {
        restore();
      } else if (lang === "ur") {
        apply();
      }
    };
    window.addEventListener("tandrust-language-change", onExplicitLanguageChange);

    let mutationTimer = null;
    const mutationObserver = new MutationObserver(() => {
      if (!isUrdu()) return;
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(apply, 60);
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true, characterData: true });

    window.addEventListener("popstate", onRouteChange);
    window.addEventListener("load", onRouteChange);

    apply();

    return () => {
      languageObserver.disconnect();
      mutationObserver.disconnect();
      clearTimeout(mutationTimer);
      window.removeEventListener("popstate", onRouteChange);
      window.removeEventListener("tandrust-language-change", onExplicitLanguageChange);
      window.removeEventListener("load", onRouteChange);
      clearTimeout(routeTimer);
    };
  }, []);

  return null;
}
