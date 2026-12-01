import { ProviderCapabilities, ResourceProviderId } from '../types';

export const PROVIDER_REGISTRY: ProviderCapabilities[] = [
  {
    id: 'europepmc',
    name: 'Europe PMC',
    shortName: 'Europe PMC',
    description:
      'Open biomedical and life-science literature database with full abstracts, ORCID author links, DOI/PMCID indexing, and open-access full-text pointers.',
    baseDomain: 'www.ebi.ac.uk/europepmc',
    homepageUrl: 'https://europepmc.org/',
    supportedTypes: ['research_paper', 'review_article', 'medical_reference'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Metadata and full abstracts load directly over CORS. External PDF links open in a new tab or can be uploaded manually if the remote PDF host restricts cross-origin fetch.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'pubmed',
    name: 'PubMed (NCBI)',
    shortName: 'PubMed',
    description:
      'National Library of Medicine MEDLINE database of peer-reviewed biomedical research articles, pharmacology trials, and review abstracts.',
    baseDomain: 'eutils.ncbi.nlm.nih.gov',
    homepageUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    supportedTypes: ['research_paper', 'review_article', 'medical_reference'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Abstracts and PubMed metadata load live via NCBI E-utilities JSON/XML. Full-text PDFs are linked externally via PMC or publisher DOI when available.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'pmc',
    name: 'PubMed Central (PMC)',
    shortName: 'PMC',
    description:
      'Free full-text archive of biomedical and pharmaceutical journal literature at the U.S. National Library of Medicine.',
    baseDomain: 'pmc.ncbi.nlm.nih.gov',
    homepageUrl: 'https://pmc.ncbi.nlm.nih.gov/',
    supportedTypes: ['research_paper', 'review_article'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Full-text article links open on PMC directly. Remote PMC PDF endpoints restrict cross-origin byte download; download from PMC and drop the PDF into Upload Resource to index locally.',
    apiOrCorsLimitationNote:
      'PMC XML metadata searches live over CORS, while PMC PDF binary fetches are blocked by origin CORS policy in browsers without a server proxy.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'ncbi_bookshelf',
    name: 'NCBI Bookshelf',
    shortName: 'NCBI Bookshelf',
    description:
      'Free online biomedical reference books, clinical manuals (StatPearls), and academic textbook chapters maintained by NCBI.',
    baseDomain: 'www.ncbi.nlm.nih.gov/books',
    homepageUrl: 'https://www.ncbi.nlm.nih.gov/books/',
    supportedTypes: ['textbook', 'medical_reference', 'educational_material'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Chapter citations and stable NBK links load live via NCBI E-utilities; full chapters read cleanly on NCBI Bookshelf and save as structured references.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'openstax',
    name: 'OpenStax',
    shortName: 'OpenStax',
    description:
      'Peer-reviewed, openly licensed (CC BY 4.0) college textbooks including Anatomy & Physiology 2e, Biology 2e, Chemistry 2e, and Microbiology.',
    baseDomain: 'openstax.org',
    homepageUrl: 'https://openstax.org/subjects/science',
    supportedTypes: ['textbook', 'educational_material', 'anatomical_diagram'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Official textbook catalog searches live via OpenStax CMS API. Official PDF download links open directly from assets.openstax.org (large PDFs save locally and index via Upload Resource).',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'wikimedia',
    name: 'Wikimedia Commons',
    shortName: 'Wikimedia',
    description:
      'Open-licensed anatomical illustrations, microscopy slides, histology micrographs, and laboratory apparatus figures with explicit Creative Commons metadata.',
    baseDomain: 'commons.wikimedia.org',
    homepageUrl: 'https://commons.wikimedia.org/',
    supportedTypes: [
      'anatomical_diagram',
      'histology_image',
      'scientific_illustration',
      'laboratory_apparatus',
      'model_3d'
    ],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Direct one-click import into PharmaLab Visual Library or Histology Review Queue (IndexedDB) with creator attribution and license preservation.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'pubchem',
    name: 'PubChem (NIH)',
    shortName: 'PubChem',
    description:
      'Public-domain 2D chemical structures, IUPAC names, molecular formulas, and compound records maintained by NIH / NCBI.',
    baseDomain: 'pubchem.ncbi.nlm.nih.gov',
    homepageUrl: 'https://pubchem.ncbi.nlm.nih.gov/',
    supportedTypes: ['scientific_illustration', 'medical_reference', 'model_3d'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      '2D PNG compound diagrams and 3D SDF structures import directly into PharmaLab as Public Domain chemistry assets.',
    defaultEnabled: true,
    requiresApiKey: false
  },
  {
    id: 'gbif',
    name: 'GBIF Botanical',
    shortName: 'GBIF',
    description:
      'Open biodiversity herbarium plates and medicinal plant specimen photography aligned with BP105T Pharmacognosy.',
    baseDomain: 'api.gbif.org',
    homepageUrl: 'https://www.gbif.org/',
    supportedTypes: ['scientific_illustration'],
    corsSearchSupported: true,
    accessMode: 'live_cors_api',
    directBrowserPdfImportNote:
      'Medicinal plant photography imports directly into PharmaLab Visual Library when CC/PD licensed.',
    defaultEnabled: false,
    requiresApiKey: false
  },
  {
    id: 'histology_guide',
    name: 'Histology Guide',
    shortName: 'Histology Guide',
    description:
      'Peer-reviewed virtual microscopy slide atlas with high-magnification tissue exploration, slide descriptions, and teaching keys.',
    baseDomain: 'histologyguide.org',
    homepageUrl: 'https://histologyguide.org/',
    supportedTypes: ['histology_image', 'educational_material', 'practical_guide'],
    corsSearchSupported: false,
    accessMode: 'portal_connect',
    directBrowserPdfImportNote:
      'Connects directly via official portal/slide search links without automated HTML scraping or unauthorized bulk tile downloading.',
    apiOrCorsLimitationNote:
      'No public CORS API; multi-resolution virtual slide viewer runs on histologyguide.org. Save official slide links here or upload openly permitted micrographs for local Virtual Microscope review.',
    defaultEnabled: false,
    requiresApiKey: false,
    searchPortalTemplate: 'https://histologyguide.org/search/search.html?q={query}'
  },
  {
    id: 'university_histology',
    name: 'University Microscopy & Histology Collections',
    shortName: 'Univ. Histology',
    description:
      'Trusted academic atlases including University of Michigan Virtual Slide Collection, UWA Blue Histology, and University of Utah WebPath.',
    baseDomain: 'histology.medicine.umich.edu',
    homepageUrl: 'https://histology.medicine.umich.edu/',
    supportedTypes: ['histology_image', 'anatomical_diagram', 'educational_material'],
    corsSearchSupported: false,
    accessMode: 'portal_connect',
    directBrowserPdfImportNote:
      'Provides direct portal links to university open histology atlases (Michigan CC BY-NC-SA, Blue Histology, WebPath) plus verified URL/file attachment.',
    apiOrCorsLimitationNote:
      'University web servers do not expose public CORS search APIs or automated bulk WSI downloads; resources link cleanly with explicit copyright notice or attach locally when permitted.',
    defaultEnabled: false,
    requiresApiKey: false
  },
  {
    id: 'open_educational_repos',
    name: 'Open Educational Repositories (LibreTexts · MIT OCW · OER Commons)',
    shortName: 'OER Repositories',
    description:
      'Openly licensed chemistry, anatomy, microbiology, and pharmaceutical science courseware across LibreTexts, MIT OpenCourseWare, and OER Commons.',
    baseDomain: 'chem.libretexts.org',
    homepageUrl: 'https://chem.libretexts.org/',
    supportedTypes: ['textbook', 'practical_guide', 'educational_material', 'video_embed'],
    corsSearchSupported: false,
    accessMode: 'portal_connect',
    directBrowserPdfImportNote:
      'Search portals open cleanly in new tabs; paste any open PDF, video URL, or page URL into Import from URL to attach or import locally.',
    apiOrCorsLimitationNote:
      'Browser CORS prevents scraping full external OER web pages without a backend proxy; use official portal search + URL/DOI intake.',
    defaultEnabled: false,
    requiresApiKey: false
  },
  {
    id: 'direct_url_upload',
    name: 'Universal URL & Local File Pipeline',
    shortName: 'URL & Upload',
    description:
      'Direct importer for DOIs (Crossref), PMIDs, Wikimedia URLs, YouTube/Vimeo educational videos, local PDFs, images, 3D GLB/GLTF/OBJ models, CSV/JSON datasets, and annotation packs.',
    baseDomain: 'local.indexeddb',
    supportedTypes: [
      'textbook',
      'research_paper',
      'histology_image',
      'model_3d',
      'video_embed',
      'dataset',
      'annotation_pack',
      'laboratory_apparatus',
      'practical_guide'
    ],
    corsSearchSupported: false,
    accessMode: 'local_and_url',
    directBrowserPdfImportNote:
      'All local files are validated, parsed, and stored directly in PharmaLab IndexedDB libraries with duplicate checks and license auditing.',
    defaultEnabled: false,
    requiresApiKey: false
  }
];

export const PROVIDER_BY_ID: Record<ResourceProviderId, ProviderCapabilities> =
  PROVIDER_REGISTRY.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ResourceProviderId, ProviderCapabilities>
  );

export function getDefaultEnabledProviders(): Record<ResourceProviderId, boolean> {
  return PROVIDER_REGISTRY.reduce(
    (acc, item) => {
      acc[item.id] = item.defaultEnabled;
      return acc;
    },
    {} as Record<ResourceProviderId, boolean>
  );
}
