import {
  AcquisitionMethod,
  DatasetPreview,
  LicenseStatus,
  ResourceType,
  ScientificResourceItem,
  UniversalResourceCategory
} from '../types';
import {
  buildDatasetPreviewFromFileOrText,
  createTimeoutSignal,
  detectResourceUrlKind,
  extractYear,
  inferLicenseStatus,
  mapResourceToUniversalCategory,
  sanitizeHttpUrl,
  stripMarkup
} from '../utils';
import { inferDepartmentsFromText, inferVisualCategoryFromText } from './europePmcProvider';

export interface UrlResolutionResult {
  item: ScientificResourceItem;
  recommendedMethod: AcquisitionMethod;
  universalCategory: UniversalResourceCategory;
  corsFetchPermitted: boolean;
  corsNotice?: string;
  detectedKindLabel: string;
  fetchedBlob?: Blob;
  fetchedArrayBuffer?: ArrayBuffer;
  datasetPreview?: DatasetPreview;
  fetchedRawText?: string;
  resolvedSteps: string[];
}

function defaultTitleFromUrl(urlStr: string, fallback = 'External Scientific Resource'): string {
  try {
    const u = new URL(urlStr);
    const segment = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
    return decodeURIComponent(segment)
      .replace(/\.[a-z0-9]{1,6}$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim() || fallback;
  } catch {
    return fallback;
  }
}

async function resolveCrossrefDoi(doi: string, signal?: AbortSignal): Promise<ScientificResourceItem> {
  const cleanDoi = doi.trim();
  const doiUrl = `https://doi.org/${encodeURIComponent(cleanDoi).replace(/%2F/g, '/')}`;
  const { signal: timed, cleanup } = createTimeoutSignal(signal, 10000);
  try {
    const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`, {
      signal: timed
    });
    if (!res.ok) throw new Error(`Crossref DOI lookup returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      message?: {
        title?: string[];
        author?: Array<{ given?: string; family?: string }>;
        'container-title'?: string[];
        publisher?: string;
        published?: { 'date-parts'?: number[][] };
        abstract?: string;
        license?: Array<{ URL?: string }>;
        URL?: string;
        type?: string;
        link?: Array<{ URL?: string; 'content-type'?: string }>;
      };
    };
    const msg = data.message;
    const title = (msg?.title?.[0] || `DOI ${cleanDoi}`).trim();
    const authors = (msg?.author || [])
      .map((a) => [a.given, a.family].filter(Boolean).join(' ').trim())
      .filter(Boolean);
    const year = msg?.published?.['date-parts']?.[0]?.[0] || null;
    const journal = msg?.['container-title']?.[0] || msg?.publisher || 'Crossref Registered Publisher';
    const rawAbstract = stripMarkup(msg?.abstract || '');
    const licenseUrl = sanitizeHttpUrl(msg?.license?.[0]?.URL || '') || undefined;
    const inferredLicense = licenseUrl
      ? licenseUrl.includes('creativecommons.org')
        ? `Creative Commons (${licenseUrl.split('/').filter(Boolean).slice(-2).join(' ')})`
        : 'Publisher License Listed'
      : 'License Unverified';
    const isPermissive = Boolean(licenseUrl && /creativecommons\.org\/licenses\/(?:by|zero|publicdomain)/i.test(licenseUrl));
    const pdfLink = msg?.link?.find((l) => (l['content-type'] || '').includes('pdf'))?.URL;
    const sourceUrl = sanitizeHttpUrl(msg?.URL) || doiUrl;
    const combinedText = `${title} ${rawAbstract} ${journal}`;

    return {
      id: `doi_${cleanDoi.replace(/[^a-z0-9]+/gi, '_')}`,
      providerId: 'direct_url_upload',
      providerName: journal,
      title,
      resourceType: msg?.type?.includes('book') ? 'textbook' : 'research_paper',
      authors,
      journalOrPublisher: journal,
      publicationDate: year ? String(year) : 'Date Unverified',
      year,
      summary: rawAbstract || `Verified DOI record (${cleanDoi}) retrieved via Crossref metadata API.`,
      abstractText: rawAbstract || undefined,
      sourceUrl,
      pdfUrl: sanitizeHttpUrl(pdfLink) || undefined,
      license: inferredLicense,
      licenseUrl,
      licenseStatus: licenseUrl ? (isPermissive ? 'verified_open' : 'verified_restricted') : 'license_unverified',
      attribution: authors.length > 0 ? `${authors.slice(0, 3).join(', ')} (${year || 'n.d.'}). ${title}. DOI: ${cleanDoi}` : `${title}. DOI: ${cleanDoi}`,
      isOpenAccess: isPermissive,
      isPermissiveLicense: isPermissive,
      licenseWarning: licenseUrl
        ? undefined
        : 'Crossref returned no open Creative Commons license URL — marked License Unverified.',
      accessType: pdfLink ? 'open_access_pdf' : 'abstract_only',
      canDirectImportVisual: false,
      canAttemptDirectPdfImport: Boolean(sanitizeHttpUrl(pdfLink)),
      identifiers: { doi: cleanDoi },
      topics: [journal],
      suggestedCategory: inferVisualCategoryFromText(combinedText),
      suggestedUniversalCategory: msg?.type?.includes('book') ? 'books_pdfs' : 'research_papers',
      suggestedDepartments: inferDepartmentsFromText(combinedText),
      relevanceScore: 95
    };
  } finally {
    cleanup();
  }
}

async function resolvePubMedOrPmc(opts: { pmid?: string; pmcid?: string; url: string }, signal?: AbortSignal): Promise<ScientificResourceItem> {
  const { signal: timed, cleanup } = createTimeoutSignal(signal, 10000);
  try {
    const queryStr = opts.pmcid ? `${opts.pmcid}[PMCID]` : `${opts.pmid}[PMID]`;
    const epmcUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(
      queryStr
    )}&resultType=core&format=json&pageSize=1`;
    const res = await fetch(epmcUrl, { signal: timed });
    if (!res.ok) throw new Error(`Europe PMC / PubMed lookup returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      resultList?: {
        result?: Array<{
          id?: string;
          pmid?: string;
          pmcid?: string;
          doi?: string;
          title?: string;
          authorString?: string;
          journalTitle?: string;
          pubYear?: string;
          abstractText?: string;
          isOpenAccess?: string;
          license?: string;
        }>;
      };
    };
    const hit = data.resultList?.result?.[0];
    if (!hit) {
      throw new Error('Identifier not found in PubMed / Europe PMC index.');
    }
    const title = stripMarkup(hit.title || `Record ${opts.pmcid || opts.pmid}`);
    const authors = (hit.authorString || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const year = extractYear(hit.pubYear);
    const isOA = hit.isOpenAccess === 'Y';
    const license = hit.license ? hit.license.toUpperCase() : isOA ? 'Open Access (Check PMC Terms)' : 'License Unverified';
    const licenseStatus = inferLicenseStatus(license, Boolean(hit.license && /cc/i.test(hit.license)));
    const pmcid = hit.pmcid || opts.pmcid;
    const pdfUrl = pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/pdf/` : undefined;
    const sourceUrl = sanitizeHttpUrl(opts.url) || (pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` : `https://pubmed.ncbi.nlm.nih.gov/${hit.pmid || opts.pmid}/`);
    const abstractText = stripMarkup(hit.abstractText || '');
    const combinedText = `${title} ${abstractText}`;

    return {
      id: `${pmcid || hit.pmid || 'pubmed'}_${Date.now()}`,
      providerId: pmcid ? 'pmc' : 'pubmed',
      providerName: pmcid ? 'PubMed Central (PMC)' : 'PubMed (NCBI)',
      title,
      resourceType: 'research_paper',
      authors,
      journalOrPublisher: hit.journalTitle || 'MEDLINE / NCBI',
      publicationDate: hit.pubYear || 'Date Listed at Source',
      year,
      summary: abstractText ? abstractText.slice(0, 280) + (abstractText.length > 280 ? '…' : '') : `Retrieved from ${pmcid ? 'PMC' : 'PubMed'}.`,
      abstractText: abstractText || undefined,
      sourceUrl,
      pdfUrl,
      license,
      licenseStatus,
      attribution: `${authors.slice(0, 3).join(', ')} (${hit.pubYear || 'n.d.'}). ${title}. ${hit.journalTitle || ''}`,
      isOpenAccess: isOA,
      isPermissiveLicense: licenseStatus === 'verified_open',
      licenseWarning: licenseStatus === 'license_unverified' ? 'Open license could not be verified — marked License Unverified.' : undefined,
      accessType: pdfUrl && isOA ? 'open_access_pdf' : 'abstract_only',
      canDirectImportVisual: false,
      canAttemptDirectPdfImport: Boolean(pdfUrl),
      identifiers: {
        pmid: hit.pmid || opts.pmid,
        pmcid,
        doi: hit.doi
      },
      topics: [hit.journalTitle || 'Biomedical Literature'].filter(Boolean),
      suggestedCategory: inferVisualCategoryFromText(combinedText),
      suggestedUniversalCategory: 'research_papers',
      suggestedDepartments: inferDepartmentsFromText(combinedText),
      relevanceScore: 95
    };
  } finally {
    cleanup();
  }
}

async function resolveWikimediaFileUrl(url: string, fileTitle?: string, signal?: AbortSignal): Promise<ScientificResourceItem> {
  const titleQuery = fileTitle || `File:${decodeURIComponent(url.split('/').pop() || '')}`;
  const { signal: timed, cleanup } = createTimeoutSignal(signal, 10000);
  try {
    const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      titleQuery
    )}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`;
    const res = await fetch(api, { signal: timed });
    if (!res.ok) throw new Error(`Wikimedia API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid?: number;
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              width?: number;
              height?: number;
              mime?: string;
              extmetadata?: {
                Artist?: { value?: string };
                LicenseShortName?: { value?: string };
                LicenseUrl?: { value?: string };
                ImageDescription?: { value?: string };
              };
            }>;
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages || {});
    const page = pages[0];
    const info = page?.imageinfo?.[0];
    if (!info || !info.url) {
      throw new Error('Could not resolve direct image file on Wikimedia Commons.');
    }
    const cleanTitle = (page.title || titleQuery).replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
    const artist = stripMarkup(info.extmetadata?.Artist?.value || '') || 'Wikimedia Contributor';
    const license = stripMarkup(info.extmetadata?.LicenseShortName?.value || '') || 'License Unverified';
    const licenseUrl = sanitizeHttpUrl(info.extmetadata?.LicenseUrl?.value) || undefined;
    const desc = stripMarkup(info.extmetadata?.ImageDescription?.value || '') || cleanTitle;
    const isHistology = /histolog|stain|section|microscop|epithel|glomerul|pancreas|liver|stomach|trachea|artery/i.test(
      `${cleanTitle} ${desc}`
    );
    const licenseStatus = inferLicenseStatus(license);

    return {
      id: `wm_${page.pageid || Date.now()}`,
      providerId: 'wikimedia',
      providerName: 'Wikimedia Commons',
      title: cleanTitle,
      resourceType: isHistology ? 'histology_image' : 'scientific_illustration',
      authors: [artist],
      journalOrPublisher: 'Wikimedia Commons',
      publicationDate: 'Wikimedia Repository',
      year: null,
      summary: desc.slice(0, 260) + (desc.length > 260 ? '…' : ''),
      abstractText: desc,
      sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title || titleQuery)}`,
      imageUrl: sanitizeHttpUrl(info.url) || undefined,
      previewUrl: sanitizeHttpUrl(info.thumburl || info.url) || undefined,
      license,
      licenseUrl,
      licenseStatus,
      attribution: `${artist} · ${license} · Wikimedia Commons`,
      isOpenAccess: true,
      isPermissiveLicense: licenseStatus === 'verified_open',
      licenseWarning: licenseStatus === 'license_unverified' ? 'License unverified at Wikimedia Commons.' : undefined,
      accessType: 'open_image',
      canDirectImportVisual: true,
      canAttemptDirectPdfImport: false,
      identifiers: { wikimediaPageId: page.pageid ? String(page.pageid) : undefined },
      topics: [isHistology ? 'Histology' : 'Scientific Visual'],
      suggestedCategory: isHistology ? 'microscopy' : inferVisualCategoryFromText(`${cleanTitle} ${desc}`),
      suggestedUniversalCategory: isHistology ? 'microscopy_histology' : 'images_diagrams',
      suggestedDepartments: inferDepartmentsFromText(`${cleanTitle} ${desc}`),
      mimeType: info.mime,
      width: info.width,
      height: info.height,
      relevanceScore: 92
    };
  } finally {
    cleanup();
  }
}

export async function resolveUrlToScientificResource(
  rawUrlInput: string,
  signal?: AbortSignal
): Promise<UrlResolutionResult> {
  const steps: string[] = [];
  const detected = detectResourceUrlKind(rawUrlInput);

  if (detected.kind === 'invalid') {
    throw new Error(detected.reason);
  }
  steps.push(`Detected input as ${detected.kind.replace(/_/g, ' ')}`);

  // 1. DOI -> Crossref Live API
  if (detected.kind === 'doi') {
    steps.push(`Querying Crossref metadata API for DOI ${detected.doi}`);
    const item = await resolveCrossrefDoi(detected.doi, signal);
    return {
      item,
      recommendedMethod: item.canAttemptDirectPdfImport ? 'import' : 'link',
      universalCategory: item.suggestedUniversalCategory || 'research_papers',
      corsFetchPermitted: true,
      detectedKindLabel: 'Academic DOI (Crossref Metadata Verified)',
      resolvedSteps: steps
    };
  }

  // 2. PMID / PMCID -> Europe PMC / PubMed Live API
  if (detected.kind === 'pmid' || detected.kind === 'pmcid') {
    steps.push(`Querying PubMed / Europe PMC metadata for ${detected.kind === 'pmid' ? `PMID ${detected.pmid}` : detected.pmcid}`);
    const item = await resolvePubMedOrPmc(
      {
        pmid: detected.kind === 'pmid' ? detected.pmid : undefined,
        pmcid: detected.kind === 'pmcid' ? detected.pmcid : undefined,
        url: detected.url
      },
      signal
    );
    return {
      item,
      recommendedMethod: 'link',
      universalCategory: 'research_papers',
      corsFetchPermitted: true,
      corsNotice: item.pdfUrl
        ? 'PMC PDF endpoints normally restrict browser CORS byte downloads; save reference link or download & drop PDF locally.'
        : undefined,
      detectedKindLabel: detected.kind === 'pmcid' ? 'PubMed Central Article' : 'PubMed Record',
      resolvedSteps: steps
    };
  }

  // 3. Video Embed (YouTube / Vimeo)
  if (detected.kind === 'video_embed') {
    steps.push(`Validated official ${detected.embed.provider} video ID (${detected.embed.videoId})`);
    let videoTitle = `${detected.embed.provider === 'youtube' ? 'YouTube' : 'Vimeo'} Scientific Video (${detected.embed.videoId})`;
    let authorName = detected.embed.provider === 'youtube' ? 'YouTube Creator' : 'Vimeo Creator';
    try {
      const { signal: timed, cleanup } = createTimeoutSignal(signal, 6000);
      try {
        const oembedEndpoint =
          detected.embed.provider === 'youtube'
            ? `https://www.youtube.com/oembed?url=${encodeURIComponent(detected.embed.watchUrl)}&format=json`
            : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(detected.embed.watchUrl)}`;
        const r = await fetch(oembedEndpoint, { signal: timed });
        if (r.ok) {
          const j = (await r.json()) as { title?: string; author_name?: string };
          if (j.title) videoTitle = j.title;
          if (j.author_name) authorName = j.author_name;
          steps.push('Fetched official oEmbed video title and creator');
        }
      } finally {
        cleanup();
      }
    } catch {
      steps.push('Video oEmbed title lookup skipped; using verified canonical video embed URL');
    }

    const item: ScientificResourceItem = {
      id: `video_${detected.embed.provider}_${detected.embed.videoId}`,
      providerId: 'direct_url_upload',
      providerName: detected.embed.provider === 'youtube' ? 'YouTube (No-Cookie Embed)' : 'Vimeo Embed',
      title: videoTitle,
      resourceType: 'video_embed',
      authors: [authorName],
      journalOrPublisher: detected.embed.provider === 'youtube' ? 'YouTube' : 'Vimeo',
      publicationDate: 'Embedded Media',
      year: null,
      summary: `Educational video connected via verified ${detected.embed.provider} embed URL.`,
      sourceUrl: detected.embed.watchUrl,
      embedUrl: detected.embed.embedUrl,
      embedProvider: detected.embed.provider,
      license: 'License Unverified (Streaming Platform Terms)',
      licenseStatus: 'license_unverified',
      attribution: `${authorName} via ${detected.embed.provider}`,
      isOpenAccess: true,
      isPermissiveLicense: false,
      licenseWarning: 'Embedded via official streaming player; copyright belongs to original channel creator.',
      accessType: 'embed_media',
      canDirectImportVisual: false,
      canAttemptDirectPdfImport: false,
      identifiers: { videoId: detected.embed.videoId },
      topics: ['Video Demonstration'],
      suggestedCategory: 'clinical',
      suggestedUniversalCategory: 'videos',
      suggestedDepartments: inferDepartmentsFromText(videoTitle),
      relevanceScore: 90
    };
    return {
      item,
      recommendedMethod: 'embed',
      universalCategory: 'videos',
      corsFetchPermitted: true,
      detectedKindLabel: `Verified ${detected.embed.provider.toUpperCase()} Video Embed`,
      resolvedSteps: steps
    };
  }

  // 4. Wikimedia Commons File URL
  if (detected.kind === 'wikimedia') {
    try {
      steps.push('Querying Wikimedia Commons API for authentic license & resolution metadata');
      const item = await resolveWikimediaFileUrl(detected.url, detected.fileTitle, signal);
      return {
        item,
        recommendedMethod: 'import',
        universalCategory: item.suggestedUniversalCategory || 'images_diagrams',
        corsFetchPermitted: true,
        detectedKindLabel: 'Wikimedia Commons Media File',
        resolvedSteps: steps
      };
    } catch {
      steps.push('Wikimedia API title lookup fell back to direct URL link');
    }
  }

  // 5. Whole-Slide Imaging (.svs, .ndpi, .mrxs, .scn) -> Honest external limitation!
  if (detected.kind === 'wsi_file') {
    const title = defaultTitleFromUrl(detected.url, `Whole-Slide Specimen (.${detected.ext.toUpperCase()})`);
    steps.push(`Identified WSI pyramidal format (.${detected.ext.toUpperCase()}) — requires backend OpenSlide/IIIF tile server`);
    const item: ScientificResourceItem = {
      id: `wsi_${Date.now()}`,
      providerId: 'direct_url_upload',
      providerName: 'External WSI Repository',
      title,
      resourceType: 'histology_image',
      authors: [],
      journalOrPublisher: new URL(detected.url).hostname,
      publicationDate: 'Unverified',
      year: null,
      summary: `Pyramidal Whole-Slide Image (.${detected.ext.toUpperCase()}). Native multi-resolution rendering requires a server-side OpenSlide / IIIF Deep-Zoom tile backend; PharmaLab stores this safely as a reference link.`,
      sourceUrl: detected.url,
      license: 'License Unverified',
      licenseStatus: 'license_unverified',
      isOpenAccess: false,
      isPermissiveLicense: false,
      isWsiFormat: true,
      wsiFormatNote: `Pyramidal .${detected.ext.toUpperCase()} whole-slide images cannot be decoded in browser RAM cleanly without a tile server backend.`,
      licenseWarning: 'Whole-slide format saved as reference link; license unverified.',
      accessType: 'wsi_external_only',
      canDirectImportVisual: false,
      canAttemptDirectPdfImport: false,
      identifiers: {},
      topics: ['Whole-Slide Imaging', 'Histology'],
      suggestedCategory: 'microscopy',
      suggestedUniversalCategory: 'microscopy_histology',
      suggestedDepartments: ['anatomy'],
      relevanceScore: 70
    };
    return {
      item,
      recommendedMethod: 'link',
      universalCategory: 'microscopy_histology',
      corsFetchPermitted: false,
      corsNotice: item.wsiFormatNote,
      detectedKindLabel: `Whole-Slide Image (.${detected.ext.toUpperCase()}) · Server Tile Engine Required`,
      resolvedSteps: steps
    };
  }

  // 6. Direct PDF / Image / 3D / Dataset / Generic Web URL
  const safeUrl = sanitizeHttpUrl(rawUrlInput) || (detected.kind !== 'openstax' ? detected.url : detected.url);
  const hostname = new URL(safeUrl).hostname;
  const fallbackTitle = defaultTitleFromUrl(safeUrl);

  let inferredType: ResourceType = 'educational_material';
  if (detected.kind === 'direct_pdf') inferredType = 'textbook';
  else if (detected.kind === 'direct_image') inferredType = /histolog|microscop|stain/i.test(safeUrl) ? 'histology_image' : 'scientific_illustration';
  else if (detected.kind === 'direct_3d') inferredType = 'model_3d';
  else if (detected.kind === 'direct_dataset') inferredType = 'dataset';
  else if (detected.kind === 'openstax') inferredType = 'textbook';
  else if (/histologyguide|histology\.medicine\.umich|webpath|anhb\.uwa/i.test(hostname)) inferredType = 'histology_image';

  const universalCategory = mapResourceToUniversalCategory({ resourceType: inferredType });

  let corsFetchPermitted = false;
  let corsNotice: string | undefined;
  let fetchedBlob: Blob | undefined;
  let fetchedArrayBuffer: ArrayBuffer | undefined;
  let datasetPreview: DatasetPreview | undefined;
  let fetchedRawText: string | undefined;
  let byteSize: number | undefined;

  if (
    detected.kind === 'direct_image' ||
    detected.kind === 'direct_dataset' ||
    detected.kind === 'direct_3d'
  ) {
    steps.push(`Probing CORS access for ${detected.kind.replace('direct_', '').toUpperCase()} endpoint`);
    const { signal: timed, cleanup } = createTimeoutSignal(signal, 10000);
    try {
      const res = await fetch(safeUrl, { mode: 'cors', signal: timed });
      if (!res.ok) {
        corsNotice = `Remote host returned HTTP ${res.status}. Saved as external reference link or upload downloaded file locally.`;
      } else {
        const cl = Number(res.headers.get('content-length') || '0');
        if (cl > 35 * 1024 * 1024) {
          corsNotice = 'Remote file exceeds 35 MB in-memory browser cap; download manually and upload locally.';
        } else {
          if (detected.kind === 'direct_dataset') {
            const text = await res.text();
            fetchedRawText = text;
            byteSize = new Blob([text]).size;
            const fname = safeUrl.split('/').pop()?.split('?')[0] || `dataset.${detected.ext}`;
            datasetPreview = buildDatasetPreviewFromFileOrText(fname, text, byteSize);
            corsFetchPermitted = true;
            steps.push(`Parsed ${datasetPreview.format.toUpperCase()} dataset (${datasetPreview.rowCount ?? 0} entries)`);
          } else if (detected.kind === 'direct_image') {
            const blob = await res.blob();
            if (blob.type.startsWith('image/')) {
              fetchedBlob = blob;
              byteSize = blob.size;
              corsFetchPermitted = true;
              steps.push('Verified image binary over CORS');
            } else {
              corsNotice = 'Remote URL did not return image bytes; linking externally instead.';
            }
          } else if (detected.kind === 'direct_3d') {
            const buf = await res.arrayBuffer();
            fetchedArrayBuffer = buf;
            byteSize = buf.byteLength;
            corsFetchPermitted = true;
            steps.push(`Fetched ${(buf.byteLength / 1024).toFixed(0)} KB 3D model binary`);
          }
        }
      }
    } catch {
      corsNotice =
        'Origin server blocks cross-origin browser download (CORS policy). Save as a verified External Link, or download the file to your device and use Upload Resource.';
      steps.push('Remote CORS restricted direct binary fetch — switched gracefully to safe Link mode');
    } finally {
      cleanup();
    }
  } else if (detected.kind === 'direct_pdf') {
    corsNotice =
      'Direct PDF URL recorded. Attempt browser fetch on import or download PDF and attach locally if server enforces CORS.';
    corsFetchPermitted = false;
  } else if (detected.kind === 'external_webpage') {
    corsNotice =
      'Browser security prevents automated HTML scraping on arbitrary websites without a server proxy. Save cleanly as a connected external reference with source attribution.';
  }

  const licenseStatus: LicenseStatus = 'license_unverified';
  const item: ScientificResourceItem = {
    id: `url_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    providerId: 'direct_url_upload',
    providerName: hostname,
    title: fallbackTitle,
    resourceType: inferredType,
    authors: [],
    journalOrPublisher: hostname,
    publicationDate: 'External URL',
    year: null,
    summary: `Connected via ${hostname}. Verify author and reuse permissions from the original source page.`,
    sourceUrl: safeUrl,
    pdfUrl: detected.kind === 'direct_pdf' ? safeUrl : undefined,
    imageUrl: detected.kind === 'direct_image' ? safeUrl : undefined,
    previewUrl: detected.kind === 'direct_image' ? safeUrl : undefined,
    modelUrl: detected.kind === 'direct_3d' ? safeUrl : undefined,
    datasetUrl: detected.kind === 'direct_dataset' ? safeUrl : undefined,
    license: 'License Unverified',
    licenseStatus,
    attribution: `Source: ${hostname}`,
    isOpenAccess: false,
    isPermissiveLicense: false,
    licenseWarning: 'License could not be auto-verified from external URL — marked License Unverified until confirmed.',
    accessType: detected.kind === 'direct_pdf' ? 'open_access_pdf' : 'external_portal',
    canDirectImportVisual: detected.kind === 'direct_image' && corsFetchPermitted,
    canAttemptDirectPdfImport: detected.kind === 'direct_pdf',
    identifiers: {},
    topics: [hostname],
    suggestedCategory: inferredType === 'histology_image' ? 'microscopy' : inferVisualCategoryFromText(safeUrl),
    suggestedUniversalCategory: universalCategory,
    suggestedDepartments: inferDepartmentsFromText(`${fallbackTitle} ${safeUrl}`),
    byteSize,
    relevanceScore: 75
  };

  return {
    item,
    recommendedMethod: corsFetchPermitted ? 'import' : 'link',
    universalCategory,
    corsFetchPermitted,
    corsNotice,
    detectedKindLabel:
      detected.kind === 'direct_pdf'
        ? 'Direct PDF URL'
        : detected.kind === 'direct_image'
          ? 'Image URL'
          : detected.kind === 'direct_3d'
            ? `3D Model URL (.${detected.ext.toUpperCase()})`
            : detected.kind === 'direct_dataset'
              ? `Dataset URL (.${detected.ext.toUpperCase()})`
              : 'External Web Reference',
    fetchedBlob,
    fetchedArrayBuffer,
    datasetPreview,
    fetchedRawText,
    resolvedSteps: steps
  };
}
