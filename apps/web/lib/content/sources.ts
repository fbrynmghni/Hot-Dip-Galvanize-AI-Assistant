export type SourceEntry = {
  org: "AGA" | "GAA";
  title: string;
  href: string;
};

// Konsolidasi semua URL yang disitasi di halaman /learn. Satu-satunya tempat
// daftar ini dipelihara supaya /sources tidak diam-diam kadaluarsa dari artikel.
export const SOURCES: SourceEntry[] = [
  { org: "AGA", title: "Hot-Dip Galvanizing Process", href: "https://galvanizeit.org/hot-dip-galvanizing/hdg-process" },
  { org: "AGA", title: "Surface Preparation Prior to Galvanizing", href: "https://galvanizeit.org/knowledgebase/article/surface-preparation-prior-to-galvanizing" },
  { org: "GAA", title: "The Galvanizing Process — After Fabrication Design Manual", href: "https://designmanual.gaa.com.au/index.php/process/the-galvanizing-process/" },
  { org: "AGA", title: "Zinc Coatings (technical publication)", href: "https://galvanizeit.org/uploads/publications/Zinc_Coatings.pdf" },
  { org: "AGA", title: "Batch / After-Fabrication Hot-Dip Galvanizing", href: "https://galvanizeit.org/corrosion/corrosion-protection/zinc-coatings/batch-hot-dip-galvanizing" },
  { org: "GAA", title: "Metallurgy of Galvanizing — After Fabrication Design Manual", href: "https://designmanual.gaa.com.au/index.php/process/metallurgy-of-galvanizing/" },
  { org: "AGA", title: "Silicon Content of Steel", href: "https://galvanizeit.org/knowledgebase/article/silicon-content-of-steel" },
  { org: "AGA", title: "Evaluating Steel Chemistry Prior to Galvanizing", href: "https://galvanizeit.org/knowledgebase/article/evaluating-steel-chemistry-prior-to-galvanizing" },
  { org: "GAA", title: "Factors That Influence Appearance", href: "https://gaa.com.au/factors-that-influence-appearance/" },
  { org: "AGA", title: "Venting & Drainage — Design Considerations", href: "https://galvanizeit.org/design-and-fabrication/design-considerations/venting-and-drainage" },
  { org: "AGA", title: "Required Vent & Drain Holes for Hollow Structural Sections & Handrail Tubing", href: "https://galvanizeit.org/knowledgebase/article/required-vent-drain-holes-for-hollow-structural-sections-handrail-tubing" },
  { org: "GAA", title: "Venting & Draining Guide", href: "https://gaa.com.au/venting-draining-guide/" },
  { org: "AGA", title: "Minimizing the Risk of Warpage and Distortion (ASTM A384)", href: "https://galvanizeit.org/knowledgebase/article/minimizing-the-risk-of-warpage-and-distortion" },
  { org: "AGA", title: "ASTM A143 Responsibilities", href: "https://galvanizeit.org/knowledgebase/article/astm-a143-responsibilities" },
  { org: "AGA", title: "ISO 1461 vs. ASTM A123", href: "https://galvanizeit.org/knowledgebase/article/iso-1461-and-astm-a123" },
  { org: "AGA", title: "ISO 1461", href: "https://galvanizeit.org/knowledgebase/article/iso-1461" },
  { org: "AGA", title: "2024 Revision of ASTM A123", href: "https://galvanizeit.org/knowledgebase/article/2024-revision-of-astm-a123" },
  { org: "GAA", title: "Coating Thickness and Factors Influencing Thickness", href: "https://gaa.com.au/coating-thickness-and-factors-influencing-thickness/" },
  { org: "AGA", title: "Most Common Appearance Concerns on HDG Steel", href: "https://galvanizeit.org/knowledgebase/article/most-common-appearance-concerns-on-hdg-steel" },
  { org: "AGA", title: "Handling Markings on Hot-Dip Galvanized Coatings", href: "https://galvanizeit.org/knowledgebase/article/handling-markings-on-hot-dip-galvanized-coatings" },
  { org: "GAA", title: "Inspection of Hot Dip Galvanized Products", href: "https://gaa.com.au/inspection-of-hot-dip-galvanized-products/" },
  { org: "AGA", title: "Ensuring Conformance to ASTM A780", href: "https://galvanizeit.org/knowledgebase/article/ensuring-conformance-to-astm-a780" },
  { org: "AGA", title: "Touch-Up and Repair", href: "https://galvanizeit.org/designing-for-hot-dip-galvanizing/inspection/touch-up-and-repair" },
  { org: "GAA", title: "Repairing Hot Dip Galvanizing", href: "https://gaa.com.au/repair-hot-dip-galvanizing/" },
  { org: "AGA", title: "Duplex Systems: Paint or Powder Coating Over HDG", href: "https://galvanizeit.org/knowledgebase/article/duplex-systems-paint-or-powder-coating-over-hdg" },
  { org: "GAA", title: "Painting & Powder Coating Galvanizing", href: "https://gaa.com.au/painting-powder-coating-galvanizing/" },
  { org: "GAA", title: "Painting for Enhanced Durability — After Fabrication Design Manual", href: "https://designmanual.gaa.com.au/index.php/painting/painting-for-enhanced-durability/" },
  { org: "AGA", title: "Atmospheric Corrosion Performance of Hot-Dip Galvanized Steel", href: "https://galvanizeit.org/hot-dip-galvanizing/how-long-does-hdg-last/in-the-atmosphere" },
  { org: "GAA", title: "Corrosivity in the Australian Atmosphere", href: "https://gaa.com.au/2024/06/07/corrosivity-in-the-australian-atmosphere/" },
  { org: "AGA", title: "Estimating the Life of Hot-Dip Galvanized Coatings", href: "https://galvanizeit.org/knowledgebase/article/estimating-the-life-of-hot-dip-galvanized-coatings" },
  { org: "GAA", title: "Durability of Galvanizing Estimator", href: "https://gaa.com.au/durability-of-galvanizing-estimator/" },
  { org: "GAA", title: "Protective Life of Galvanized Coating — After Fabrication Design Manual", href: "https://designmanual.gaa.com.au/index.php/durability/protective-life-of-galvanized-coating/" },
  { org: "AGA", title: "Life-Cycle Cost Analysis", href: "https://galvanizeit.org/knowledgebase/article/life-cycle-cost-analysis" },
  { org: "AGA", title: "Life-Cycle Cost Calculator", href: "https://galvanizeit.org/education-and-resources/resources/life-cycle-cost-calculator" },
  { org: "AGA", title: "Terms of Use", href: "https://galvanizeit.org/about-aga/terms-of-use" },
  { org: "GAA", title: "Disclaimer", href: "https://gaa.com.au/disclaimer/" },
];
