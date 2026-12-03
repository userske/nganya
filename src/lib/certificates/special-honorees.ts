export interface SpecialHonoree {
  id: string; // e.g. "special-nganya-mogul"
  nomineeName: string;
  categoryName: string;
  rankShort: string;
  rankFormal: string;
  serial: string;
}

export const SPECIAL_HONOREES: SpecialHonoree[] = [
  {
    id: "special-nganya-mogul",
    nomineeName: "Nganya Mogul",
    categoryName: "Blogger 1 Nairobi",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-001",
  },
  {
    id: "special-litboy",
    nomineeName: "Litboy",
    categoryName: "Nganya Dance Influencer",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-002",
  },
  {
    id: "special-local-rapper",
    nomineeName: "Local Rapper",
    categoryName: "Nganya Artist Influencer",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-003",
  },
  {
    id: "special-she-rides",
    nomineeName: "She Rides",
    categoryName: "Female Influencer",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-004",
  },
  {
    id: "special-tulu-ahmad",
    nomineeName: "Tulu Ahmad",
    categoryName: "Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-005",
  },
  {
    id: "special-matatu-anthemz",
    nomineeName: "Matatu Anthemz",
    categoryName: "Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-006",
  },
  {
    id: "special-mataza",
    nomineeName: "Mataza",
    categoryName: "Fast Rising Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-007",
  },
  {
    id: "special-madgao",
    nomineeName: "Madgao",
    categoryName: "Special Tribute",
    rankShort: "SPECIAL TRIBUTE",
    rankFormal: "HONORING LEGACY & CULTURE",
    serial: "CNA-2026-SP-008",
  },
  {
    id: "special-boss-apinde",
    nomineeName: "Boss Apinde",
    categoryName: "Special Recognition",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-009",
  },
  {
    id: "special-mauzo",
    nomineeName: "Mauzo",
    categoryName: "Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-010",
  },
  {
    id: "special-coast-spotter",
    nomineeName: "Coast Spotter",
    categoryName: "Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-011",
  },
  {
    id: "special-jordan",
    nomineeName: "Jordan",
    categoryName: "Blogger",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-012",
  },
  {
    id: "special-ali-bates",
    nomineeName: "Ali Bates",
    categoryName: "Special Recognition",
    rankShort: "SPECIAL RECOGNITION",
    rankFormal: "OFFICIAL 2026 HONOREE",
    serial: "CNA-2026-SP-013",
  },
];

export function findSpecialHonoree(id: string): SpecialHonoree | undefined {
  return SPECIAL_HONOREES.find((h) => h.id === id);
}
