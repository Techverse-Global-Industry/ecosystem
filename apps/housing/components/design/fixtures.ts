/**
 * SAMPLE DATA for the /design showcase only. It mirrors the fictional seed
 * (packages/platform/db/prisma/seed.ts). Real pages read from the database.
 */
export type SampleListing = {
  code: string;
  title: string;
  type: string;
  area: string;
  city: string;
  price: number;
  period: string;
  bedrooms?: number;
  verified: boolean;
  availability: "AVAILABLE" | "PENDING_VERIFICATION" | "OCCUPIED" | "UNAVAILABLE";
  hasVideo: boolean;
};

export const sampleListings: SampleListing[] = [
  {
    code: "TGH-P-0001",
    title: "TG Mini Service Apartment",
    type: "Service apartment",
    area: "Fidjrossè",
    city: "Cotonou",
    price: 60000,
    period: "month",
    verified: true,
    availability: "AVAILABLE",
    hasVideo: true,
  },
  {
    code: "TGH-P-0002",
    title: "Self-contained room near the beach road",
    type: "Self-contained",
    area: "Fidjrossè",
    city: "Cotonou",
    price: 45000,
    period: "month",
    verified: true,
    availability: "AVAILABLE",
    hasVideo: false,
  },
  {
    code: "TGH-P-0004",
    title: "3-bedroom apartment with parking",
    type: "Apartment",
    area: "Haie Vive",
    city: "Cotonou",
    price: 350000,
    period: "month",
    bedrooms: 3,
    verified: false,
    availability: "PENDING_VERIFICATION",
    hasVideo: true,
  },
  {
    code: "TGH-P-0005",
    title: "2-bedroom apartment, first floor",
    type: "Apartment",
    area: "Cadjèhoun",
    city: "Cotonou",
    price: 180000,
    period: "month",
    bedrooms: 2,
    verified: true,
    availability: "AVAILABLE",
    hasVideo: false,
  },
  {
    code: "TGH-P-0003",
    title: "Room and parlour, quiet street",
    type: "Room & parlour",
    area: "Zogbadjè",
    city: "Abomey-Calavi",
    price: 35000,
    period: "month",
    verified: false,
    availability: "PENDING_VERIFICATION",
    hasVideo: false,
  },
  {
    code: "TGH-P-0006",
    title: "4-bedroom family house with courtyard",
    type: "House",
    area: "Ouando",
    city: "Porto-Novo",
    price: 250000,
    period: "month",
    bedrooms: 4,
    verified: false,
    availability: "PENDING_VERIFICATION",
    hasVideo: true,
  },
];

export const sampleAreas = [
  { name: "Fidjrossè", city: "Cotonou", count: 2 },
  { name: "Haie Vive", city: "Cotonou", count: 1 },
  { name: "Cadjèhoun", city: "Cotonou", count: 1 },
  { name: "Akpakpa", city: "Cotonou", count: 1 },
  { name: "Zogbadjè", city: "Abomey-Calavi", count: 1 },
  { name: "Ouando", city: "Porto-Novo", count: 1 },
  { name: "Pahou", city: "Ouidah", count: 1 },
];

export const sampleRooms = [
  { code: "MSA-R1", name: "Room 1", status: "AVAILABLE" as const },
  { code: "MSA-R2", name: "Room 2", status: "OCCUPIED" as const },
  { code: "MSA-R3", name: "Room 3", status: "AVAILABLE" as const },
];

export const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} F`;
