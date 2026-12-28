"use strict";

// Live fixtures will be rendered here once a verified match-data provider is configured.
document.getElementById("year").textContent = String(new Date().getFullYear());

const filters = ["sport", "region", "competition"].map((id) => document.getElementById(id));
filters.forEach((filter) => {
  filter.addEventListener("change", () => {
    // Keep selected filters ready for the match-data integration.
    document.dispatchEvent(new CustomEvent("prynce:sport-filter-change", {
      detail: Object.fromEntries(filters.map((item) => [item.id, item.value]))
    }));
  });
});