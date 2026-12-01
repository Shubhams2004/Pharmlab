import { DepartmentId } from '../../visual-library/types';
import { ResourceProviderId, ResourceType, ScientificResourceItem } from '../types';

export interface CuratedPortalResource {
  id: string;
  providerId: ResourceProviderId;
  providerName: string;
  title: string;
  institution: string;
  description: string;
  url: string;
  searchUrlTemplate?: string;
  license: string;
  licenseUrl?: string;
  isPermissiveLicense: boolean;
  resourceType: ResourceType;
  departments: DepartmentId[];
  topics: string[];
  accessLimitationNote: string;
}

export const CURATED_PORTAL_CONNECTORS: CuratedPortalResource[] = [
  {
    id: 'portal_histology_guide',
    providerId: 'histology_guide',
    providerName: 'Histology Guide',
    title: 'Histology Guide — Virtual Microscopy Slide Box',
    institution: 'Dr. T. Clark Brelje & Dr. Robert L. Sorenson',
    description:
      'Interactive tissue collections covering epithelia, GI tract, cardiovascular, respiratory, kidney, endocrine, and lymphoid histology.',
    url: 'https://histologyguide.org/slidebox/slidebox.html',
    searchUrlTemplate: 'https://histologyguide.org/search/search.html?q={query}',
    license: 'Educational Reference · Copyright Original Authors',
    isPermissiveLicense: false,
    resourceType: 'histology_image',
    departments: ['anatomy'],
    topics: ['Histology', 'Epithelial Tissue', 'GI Tract', 'Digestive Histology', 'BP104T'],
    accessLimitationNote:
      'Interactive tile viewer hosted externally on histologyguide.org; no bulk automated download or browser CORS API.'
  },
  {
    id: 'portal_umich_histology',
    providerId: 'university_histology',
    providerName: 'University Microscopy & Histology Collections',
    title: 'University of Michigan Medical School — Virtual Histology Lab',
    institution: 'University of Michigan Medicine',
    description:
      'Peer-reviewed medical histology slide catalog with labeled structures, organ systems, and downloadable CC-licensed teaching assets where noted.',
    url: 'https://histology.medicine.umich.edu/full-slide-list',
    searchUrlTemplate: 'https://histology.medicine.umich.edu/search/node/{query}',
    license: 'CC BY-NC-SA 3.0 (University of Michigan)',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
    isPermissiveLicense: true,
    resourceType: 'histology_image',
    departments: ['anatomy'],
    topics: ['Virtual Slides', 'Organ Histology', 'Kidney', 'Liver', 'Trachea'],
    accessLimitationNote:
      'University web atlas opens via direct portal link; WSI slide tiles require external viewer unless high-res JPEG/PNG is downloaded cleanly.'
  },
  {
    id: 'portal_blue_histology',
    providerId: 'university_histology',
    providerName: 'University Microscopy & Histology Collections',
    title: 'Blue Histology — School of Anatomy & Human Biology',
    institution: 'University of Western Australia',
    description:
      'Long-standing foundational tissue histology micrographs, quizzes, and H&E comparative staining plates for organ systems.',
    url: 'https://www.lab.anhb.uwa.edu.au/mb140/',
    license: 'Educational Fair Use · Check Source Attribution',
    isPermissiveLicense: false,
    resourceType: 'histology_image',
    departments: ['anatomy'],
    topics: ['Muscle Tissue', 'Connective Tissue', 'Blood Smear', 'Cartilage'],
    accessLimitationNote:
      'Static academic site without a search API; connects cleanly via saved portal reference.'
  },
  {
    id: 'portal_webpath_utah',
    providerId: 'university_histology',
    providerName: 'University Microscopy & Histology Collections',
    title: 'WebPath — Internet Pathology & Organ Systems Histology',
    institution: 'University of Utah Eccles Health Sciences Library',
    description:
      'Organ-by-organ normal and pathological microscopy collections covering renal, pulmonary, gastrointestinal, and endocrine tissues.',
    url: 'https://webpath.med.utah.edu/HISTHTML/HISTOL.html',
    searchUrlTemplate: 'https://webpath.med.utah.edu/search.html?q={query}',
    license: 'Educational Academic Attribution · Non-Commercial',
    isPermissiveLicense: false,
    resourceType: 'histology_image',
    departments: ['anatomy'],
    topics: ['Pathophysiology', 'Normal vs Pathology Histology', 'Glomerulus'],
    accessLimitationNote:
      'External university server without CORS API; use link/connect mode and preserve Institutional attribution.'
  },
  {
    id: 'portal_libretexts_chem',
    providerId: 'open_educational_repos',
    providerName: 'Open Educational Repositories',
    title: 'LibreTexts — Pharmaceutical, Analytical & Inorganic Chemistry',
    institution: 'UC Davis / LibreTexts Project',
    description:
      'Openly licensed analytical chemistry, limit tests, acid-base titration theory, spectroscopy, and organic pharmaceutical chemistry chapters.',
    url: 'https://chem.libretexts.org/',
    searchUrlTemplate: 'https://chem.libretexts.org/Special:Search?query={query}',
    license: 'CC BY-NC-SA 3.0 / 4.0 (varies by book)',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    isPermissiveLicense: true,
    resourceType: 'textbook',
    departments: ['inorganic', 'general_pharmacy', 'pharmacognosy'],
    topics: ['Titration', 'Inorganic Analysis', 'Buffer Solutions', 'BP106T'],
    accessLimitationNote:
      'Direct portal search and chapter bookmarking; download chapter PDF manually if offline local indexing is needed.'
  },
  {
    id: 'portal_oer_commons',
    providerId: 'open_educational_repos',
    providerName: 'Open Educational Repositories',
    title: 'OER Commons — Pharmacy, Pharmacology & Lab Manuals',
    institution: 'ISKME / Open Educational Resources Commons',
    description:
      'Searchable catalog of Creative Commons syllabi, wet-lab worksheets, microbiology manuals, and interactive science simulations.',
    url: 'https://oercommons.org/',
    searchUrlTemplate: 'https://oercommons.org/search?f.search={query}',
    license: 'Creative Commons (varies per item)',
    isPermissiveLicense: true,
    resourceType: 'practical_guide',
    departments: ['general_pharmacy', 'anatomy', 'pharmacognosy'],
    topics: ['Lab Manuals', 'Practical Protocols', 'Open Courseware'],
    accessLimitationNote:
      'External portal discovery; individual resource URLs can be pasted into Import from URL to resolve license & format.'
  },
  {
    id: 'portal_mit_ocw',
    providerId: 'open_educational_repos',
    providerName: 'Open Educational Repositories',
    title: 'MIT OpenCourseWare — Chemistry, Biology & Lab Demonstrations',
    institution: 'Massachusetts Institute of Technology',
    description:
      'University lecture notes, laboratory technique videos, and analytical instrumentation demonstrations under CC BY-NC-SA 4.0.',
    url: 'https://ocw.mit.edu/',
    searchUrlTemplate: 'https://ocw.mit.edu/search/?q={query}',
    license: 'CC BY-NC-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    isPermissiveLicense: true,
    resourceType: 'educational_material',
    departments: ['inorganic', 'anatomy', 'python'],
    topics: ['Laboratory Techniques', 'Spectroscopy', 'Quantitative Analysis'],
    accessLimitationNote:
      'External OER catalog; embeddable MIT OCW YouTube videos can be directly embedded via Import from URL.'
  }
];

export const CLIENT_VS_BACKEND_CAPABILITIES = {
  worksDirectlyInBrowser: [
    'Live CORS JSON/XML search across Europe PMC, PubMed, PMC, NCBI Bookshelf, OpenStax, Wikimedia Commons, PubChem, and GBIF',
    'Live DOI metadata resolution via Crossref API and PMID/PMCID resolution via NCBI / Europe PMC',
    'Local upload & indexing of PDFs (up to IndexedDB browser quota), high-resolution images (PNG/JPG/WEBP/SVG), 3D models (GLB/GLTF/OBJ/STL/ZIP), CSV tables, and JSON annotation datasets',
    'Official iframe video embedding for validated YouTube (youtube-nocookie) and Vimeo educational lectures',
    'Direct portal deep links to Histology Guide, Michigan Histology, Blue Histology, WebPath, LibreTexts, MIT OCW, and OER Commons without unauthorized scraping'
  ],
  requiresBackendProxyOrServer: [
    'Downloading PDFs or files from third-party university/publisher servers that deny cross-origin browser CORS requests (server-side proxy needed)',
    'Automatic HTML scraping / OpenGraph parsing of arbitrary university pages or Histology Guide HTML pages (blocked by browser Same-Origin Policy)',
    'Streaming and tiling multi-gigabyte pyramidal Whole-Slide Images (.svs, .ndpi, .mrxs, .scn) — requires a backend tile server (e.g., OpenSlide / IIPImage / IIIF Deep Zoom)'
  ]
};

export function curatedPortalToScientificResource(portal: CuratedPortalResource): ScientificResourceItem {
  return {
    id: portal.id,
    providerId: portal.providerId,
    providerName: portal.providerName,
    title: portal.title,
    resourceType: portal.resourceType,
    authors: [portal.institution],
    journalOrPublisher: portal.institution,
    publicationDate: 'Connected Portal',
    year: null,
    summary: portal.description,
    abstractText: `${portal.description} Note: ${portal.accessLimitationNote}`,
    sourceUrl: portal.url,
    license: portal.license,
    licenseUrl: portal.licenseUrl,
    licenseStatus: portal.isPermissiveLicense ? 'verified_open' : 'verified_restricted',
    attribution: `${portal.title} — ${portal.institution} (${portal.license})`,
    isOpenAccess: true,
    isPermissiveLicense: portal.isPermissiveLicense,
    licenseWarning: portal.isPermissiveLicense
      ? undefined
      : 'Educational reference portal; verify reuse terms before copying external assets.',
    accessType: 'external_portal',
    canDirectImportVisual: false,
    canAttemptDirectPdfImport: false,
    identifiers: {},
    topics: portal.topics,
    suggestedCategory: portal.resourceType === 'histology_image' ? 'microscopy' : 'clinical',
    suggestedDepartments: portal.departments,
    relevanceScore: 80
  };
}

export function buildPortalSearchUrl(portal: CuratedPortalResource, query: string): string {
  const clean = query.trim();
  if (!clean || !portal.searchUrlTemplate) return portal.url;
  return portal.searchUrlTemplate.replace('{query}', encodeURIComponent(clean));
}
