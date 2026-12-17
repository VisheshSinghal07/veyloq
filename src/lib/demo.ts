// The public demo: an invented business family shown to visitors of the landing page.
// Served from here rather than the database, so it needs no account and cannot be edited or spammed.
// Every name is made up, numbers are unreachable and addresses use example.com.
import type { Business, DocumentType, Profile } from "./types.ts";

export const DEMO_HANDLE = "1111111111";
const art = (name: string) => `/demo/${name}`;

/** Demo pages record no visits and accept no details. */
export const isDemo = (number: string) => /^11111111\d\d$/.test(number);

const phone = "+91 00000 00000";
const office = "4th Floor, Example House, Sector 18, Gurugram 122015";

export const demoProfile: Profile = {
  handle: DEMO_HANDLE,
  fullName: "Kabir Anand",
  designation: "Founder & Managing Director",
  headline: "Four companies. One handshake.",
  statement: "We make, move, furnish and power things for businesses across North India. Every company has its own team, and all of them answer to the same promise: say what we will do, then do it.",
  groupName: "Anand Group",
  group: { logoUrl: art("group.png") },
  background: "The group began in 2004 as a two-truck transport firm. Customers who trusted us with their goods asked for help storing them, then packing them, then powering their sites. Each of those requests grew into a company of its own.\n\nToday the four businesses share one set of values and one head office, and each keeps its own people, books and specialists.",
  interests: ["Manufacturing", "Logistics", "Interiors", "Solar energy", "Skill training", "Export"],
  achievements: [
    { value: "22", label: "Years in business" },
    { value: "4", label: "Companies" },
    { value: "380+", label: "People employed" },
    { value: "1,200+", label: "Customers served" },
  ],
  photoUrl: art("portrait.jpg"),
  phone,
  whatsapp: phone,
  email: "kabir@example.com",
  linkedinUrl: "https://example.com/linkedin",
  extraNumbers: [{ number: "+91 00000 00009", whatsapp: true }],
  officeAddress: office,
};

type Seed = {
  n: number; key: string; name: string; monogram: string; colours: [string, string];
  tagline: string; description: string; about: string; industry: string; designation: string;
  highlights: string[]; offeringsTitle: string; offerings: [string, string][];
  documents: [string, DocumentType, string][]; certifications: string[];
  team: [string, string][];
};

const seeds: Seed[] = [
  {
    n: 2, key: "forge", name: "Anand Forgeworks", monogram: "AF", colours: ["#e8955c", "#2e140a"],
    tagline: "Precision parts, on schedule", industry: "Manufacturing", designation: "Managing Director",
    description: "Machined and fabricated components for automotive and farm equipment makers.",
    about: "Anand Forgeworks runs two shifts across a 60,000 sq ft plant. We take drawings from first sample to repeat production, with inspection reports sent alongside every batch.",
    highlights: ["CNC machining and fabrication under one roof", "First sample in 12 working days", "Inspection report with every dispatch"],
    offeringsTitle: "What we make",
    offerings: [["Machined components", "Turned and milled parts in steel and aluminium."], ["Fabricated assemblies", "Frames, brackets and welded sub-assemblies."], ["Tooling & fixtures", "Designed and built in our own tool room."]],
    documents: [["Capability brochure", "brochure", "forge-brochure.pdf"], ["Company profile", "company_profile", "forge-profile.pdf"]],
    certifications: ["ISO 9001:2015 (sample entry)", "IATF 16949 (sample entry)"],
    team: [["Neha Kapoor", "Head of Sales"], ["Imran Qureshi", "Plant Manager"], ["Ritu Sharma", "Quality Lead"], ["Arjun Nair", "Design Engineer"]],
  },
  {
    n: 3, key: "freight", name: "Anand Freight Lines", monogram: "AL", colours: ["#6f9bff", "#0b1a3d"],
    tagline: "Distance, handled", industry: "Logistics", designation: "Chairman",
    description: "Road freight and warehousing with shipments you can follow.",
    about: "A fleet of 85 vehicles and three warehouses serving manufacturers and distributors. Every load has a named coordinator from pickup to proof of delivery.",
    highlights: ["85 owned vehicles", "Three warehouses, 1.4 lakh sq ft", "A named coordinator for every load"],
    offeringsTitle: "Services",
    offerings: [["Full truckload", "Dedicated vehicles on direct routes."], ["Part load", "Shared space at a lower cost, twice a week."], ["Warehousing", "Storage, picking, packing and dispatch."]],
    documents: [["Route and rate card", "catalogue", "freight-rates.pdf"], ["Company profile", "company_profile", "freight-profile.pdf"]],
    certifications: ["GST-compliant e-way billing (sample entry)"],
    team: [["Sunil Rana", "Operations Head"], ["Meera Iyer", "Key Accounts"], ["Harpreet Singh", "Fleet Manager"]],
  },
  {
    n: 4, key: "interiors", name: "Anand Interiors", monogram: "AI", colours: ["#d4b57a", "#2b2112"],
    tagline: "Workplaces people enjoy", industry: "Interiors", designation: "Director",
    description: "Office and retail interiors designed, built and handed over by one team.",
    about: "We plan, build and furnish offices, showrooms and clinics. One contract, one schedule and one person to call, from the first floor plan to the last light fitting.",
    highlights: ["Design and build in one contract", "Own modular furniture unit", "One-year service warranty"],
    offeringsTitle: "What we do",
    offerings: [["Office fit-outs", "Planning, civil work, electricals and furniture."], ["Retail spaces", "Showrooms and counters built to your brand."], ["Modular furniture", "Workstations and storage made to measure."]],
    documents: [["Project portfolio", "brochure", "interiors-portfolio.pdf"]],
    certifications: [],
    team: [["Ananya Bose", "Lead Designer"], ["Vikram Joshi", "Project Manager"], ["Farah Ali", "Client Relations"]],
  },
  {
    n: 5, key: "solar", name: "Anand Solar", monogram: "AS", colours: ["#57d6c4", "#06282b"],
    tagline: "Power from your own roof", industry: "Renewable Energy", designation: "Founder",
    description: "Rooftop solar for factories, warehouses and homes.",
    about: "Survey, design, installation and upkeep of rooftop solar. We show the expected saving before you sign, and monitor the system after it is switched on.",
    highlights: ["Free site survey", "Savings estimate before you commit", "Remote monitoring included"],
    offeringsTitle: "Solutions",
    offerings: [["Industrial rooftop", "Systems from 50 kW for plants and warehouses."], ["Commercial", "Schools, hospitals and offices."], ["Home", "Right-sized systems with net metering."]],
    documents: [["Solar buyer's guide", "brochure", "solar-guide.pdf"]],
    certifications: ["MNRE empanelled installer (sample entry)"],
    team: [["Devika Menon", "Solar Consultant"], ["Rahul Verma", "Installation Lead"]],
  },
];

const slugOf = (n: number) => `111111111${n}`;

export const demoBusinesses: Business[] = seeds.map((s) => ({
  slug: slugOf(s.n),
  companyName: s.name,
  monogram: s.monogram,
  tagline: s.tagline,
  description: s.description,
  about: s.about,
  industry: s.industry,
  designation: s.designation,
  ownerName: demoProfile.fullName,
  highlights: s.highlights,
  logoUrl: art(`${s.key}-logo.png`),
  bannerUrl: art(`${s.key}-banner.jpg`),
  website: `https://example.com/${s.key}`,
  email: `hello.${s.key}@example.com`,
  phone: `+91 00000 0000${s.n}`,
  whatsapp: `+91 00000 0000${s.n}`,
  address: office,
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Gurugram+122015",
  colours: { primary: s.colours[0], secondary: s.colours[1] },
  links: [{ platform: "LinkedIn", url: "https://example.com/linkedin" }, { platform: "Instagram", url: "https://example.com/instagram" }],
  offeringsTitle: s.offeringsTitle,
  offerings: s.offerings.map(([name, description], i) => ({ name, description, imageUrl: art(`${s.key}-offer-${i + 1}.jpg`) })),
  gallery: [1, 2, 3, 4, 5, 6].map((i) => art(`${s.key}-photo-${i}.jpg`)),
  team: s.team.map(([name, designation], i) => ({ number: `11111111${s.n}${i + 1}`, name, designation })),
  documents: s.documents.map(([name, type, file]) => ({ name, type, url: art(file) })),
  certifications: s.certifications,
  status: "published",
  showOnMaster: true,
}));

/** A team member's card, shaped as the database would return it. */
export function demoMember(number: string) {
  for (const b of demoBusinesses) {
    const person = b.team.find((p) => p.number === number);
    if (!person) continue;
    return {
      accountId: "",
      number,
      name: person.name,
      monogram: person.name.split(" ").map((w) => w[0]).join(""),
      designation: person.designation,
      phone: b.phone,
      whatsapp: b.whatsapp,
      email: b.email,
      linkedinUrl: undefined,
      photoUrl: undefined,
      company: { slug: b.slug, name: b.companyName, monogram: b.monogram, logoUrl: b.logoUrl, website: b.website, address: b.address, mapsUrl: b.mapsUrl, colours: b.colours },
    };
  }
}

/** What the art generator needs: one entry per company. */
export const demoArt = seeds.map(({ key, name, monogram, colours, documents, offerings }) => ({ key, name, monogram, colours, documents, offerings }));
