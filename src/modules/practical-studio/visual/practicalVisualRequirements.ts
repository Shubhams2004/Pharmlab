import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../../coverage-analyzer/practicalTypes';
import {
  PracticalVisualNeedSpec,
  PracticalVisualRequirementProfile
} from './practicalVisualTypes';

function buildProfileForEntry(
  entry: PracticalCatalogEntry
): PracticalVisualRequirementProfile {
  const id = entry.id.toLowerCase();
  const title = entry.syllabusExperimentTitle.toLowerCase();
  const subj = entry.subjectCode.toUpperCase();

  // 1. Communication / Python / purely verbal or non-visual practice modules
  if (
    subj === 'BP108P' ||
    subj === 'BP101T' ||
    entry.category === 'Communication / Case Study / Pharmacy Practice' ||
    entry.category === 'Computing / Python / Pharmacokinetic Modeling'
  ) {
    return {
      practicalCatalogId: entry.id,
      visualRequirementTier: 'optional_conceptual',
      needs: [],
      recommendedSearchQueries:
        subj === 'BP101T'
          ? ['pharmacokinetic plasma concentration time curve']
          : ['patient counseling communication pharmacy'],
      shouldShow3D: false,
      threeDGuidance:
        'This communication/computational module does not require 3D physical apparatus; conceptual charts or structured case sheets suffice when needed.',
      expectedVisualNote:
        'Non-visual practical: attach visuals only if an authentic instructional chart or clinical sheet directly aids comprehension.'
    };
  }

  const needs: PracticalVisualNeedSpec[] = [];
  const queries: string[] = [];
  let shouldShow3D = entry.applicability.requires3dApparatus;
  let threeDGuidance =
    '3D interactive apparatus helps students inspect parts and assembly angles before bench work.';

  // 2. BP107P Pharmaceutics I
  if (subj === 'BP107P') {
    if (title.includes('monograph') || title.includes('label') || title.includes('prescription')) {
      return {
        practicalCatalogId: entry.id,
        visualRequirementTier: 'recommended_visual',
        needs: [
          {
            role: 'formulation',
            category: 'Pharmaceutical formulation',
            label: 'Dosage form & prescription/label specimen',
            rationale:
              'Students need authentic examples of official monograph tables, auxiliary labels, and container types.',
            priority: 'recommended'
          }
        ],
        recommendedSearchQueries: ['pharmaceutical prescription label dosage form container'],
        shouldShow3D: false,
        threeDGuidance:
          '2D compendial label formats and dosage-form photographs are clearer than 3D models for dispensing documentation.',
        expectedVisualNote:
          'Dosage form packaging and pharmacopoeial specimen photographs are recommended.'
      };
    }

    if (title.includes('suppositor') || title.includes('pessar')) {
      needs.push(
        {
          role: 'apparatus',
          category: 'Apparatus',
          label: 'Suppository metal mould & displacement setup',
          rationale: 'Shows lubricated split mould cavities and water-bath fusion pouring.',
          priority: 'essential'
        },
        {
          role: 'formulation',
          category: 'Pharmaceutical formulation',
          label: 'Moulded torpedo suppository dosage form',
          rationale: 'Illustrates finished uniform suppository geometry and surface finish.',
          priority: 'recommended'
        }
      );
      queries.push('suppository mold pharmaceutical', 'cocoa butter suppository compounding');
      shouldShow3D = true;
    } else if (title.includes('emulsion') || title.includes('creams') || title.includes('ointments') || title.includes('gels')) {
      needs.push(
        {
          role: 'apparatus',
          category: 'Apparatus',
          label: 'Mortar, pestle & ointment slab / spatula apparatus',
          rationale: 'Shows primary emulsion triturating geometry or levigation slab technique.',
          priority: 'essential'
        },
        {
          role: 'formulation',
          category: 'Pharmaceutical formulation',
          label: 'Stable semisolid / biphasic formulation appearance',
          rationale: 'Helps distinguish creaming/cracking vs uniform glossy emulsion/ointment.',
          priority: 'recommended'
        }
      );
      queries.push('mortar pestle trituration pharmacy', 'oil in water emulsion microscopy');
      shouldShow3D = true;
    } else {
      needs.push(
        {
          role: 'apparatus',
          category: 'Apparatus',
          label: 'Compounding glassware & measuring cylinders',
          rationale: 'Essential for accurate volumetric transfer, dilution, and trituration.',
          priority: 'essential'
        },
        {
          role: 'formulation',
          category: 'Pharmaceutical formulation',
          label: 'Prepared liquid/powder dosage form & label',
          rationale: 'Connects preparation procedure to final packaged pharmaceutical product.',
          priority: 'recommended'
        }
      );
      queries.push('laboratory beaker measuring cylinder pharmacy', 'pharmaceutical compounding oral liquid');
      shouldShow3D = entry.applicability.requires3dApparatus || title.includes('syrup') || title.includes('calc');
    }
  }

  // 3. BP109P Human Anatomy & Physiology I
  else if (subj === 'BP109P') {
    if (title.includes('microscope') || id.includes('exp1')) {
      needs.push(
        {
          role: 'microscope',
          category: 'Microscope',
          label: 'Labeled compound light microscope optics & stage',
          rationale: 'Students must identify eyepiece, objective turret, Abbe condenser, iris diaphragm, and coarse/fine focus.',
          priority: 'essential'
        },
        {
          role: 'instrument',
          category: 'Instrument',
          label: 'Optical light path & magnification ray figure',
          rationale: 'Explains numerical aperture, oil immersion, and par-focal lens adjustment.',
          priority: 'recommended'
        }
      );
      queries.push('compound light microscope labeled diagram', 'microscope objective condenser optics');
      shouldShow3D = true;
    } else if (title.includes('histolog') || title.includes('tissue') || id.includes('exp2')) {
      needs.push(
        {
          role: 'histology',
          category: 'Microscope',
          label: 'Histological micrographs (epithelial, connective, muscular, nervous)',
          rationale: 'Tissue architecture cannot be learned without real stained histological photomicrographs.',
          priority: 'essential'
        },
        {
          role: 'anatomy',
          category: 'Anatomy',
          label: 'Cellular & tissue organization reference plate',
          rationale: 'Links cellular organelles to tissue staining characteristics.',
          priority: 'recommended'
        }
      );
      queries.push('epithelial tissue histology H&E micrograph', 'skeletal cardiac smooth muscle histology');
      shouldShow3D = false;
      threeDGuidance =
        'Stained tissue photomicrographs and labeled cellular schematics teach histological differentiation far better than 3D models.';
    } else if (title.includes('axial') || title.includes('appendicular') || title.includes('skeleton') || title.includes('bone')) {
      needs.push({
        role: 'anatomy',
        category: 'Anatomy',
        label: 'Human skeletal system anatomical plate',
        rationale: 'Identifies cranial sutures, vertebral regions, pelvic/pectoral girdles, and long bone landmarks.',
        priority: 'essential'
      });
      queries.push('human skeleton axial appendicular openstax diagram');
      shouldShow3D = true;
    } else if (title.includes('rbc') || title.includes('wbc') || title.includes('blood cell') || title.includes('differential') || title.includes('leucocyte')) {
      needs.push(
        {
          role: 'microscope',
          category: 'Microscope',
          label: 'Neubauer counting chamber grid / stained blood smear',
          rationale: 'Students must visually distinguish 25 RBC sub-squares, 4 WBC corner squares, or granulocyte/agranulocyte nuclei.',
          priority: 'essential'
        },
        {
          role: 'setup',
          category: 'Experimental setup',
          label: 'Hemocytometer / blood diluting pipette setup',
          rationale: 'Illustrates RBC (101) vs WBC (11) diluting pipette bulb beads and cover-glass charging.',
          priority: 'recommended'
        }
      );
      queries.push('neubauer hemocytometer grid diagram', 'leukocyte types neutrophil lymphocyte blood smear');
      shouldShow3D = title.includes('rbc') || title.includes('wbc');
    } else if (title.includes('haemoglobin') || title.includes('hemoglobin') || title.includes('bleeding') || title.includes('clotting') || title.includes('blood group') || title.includes('esr')) {
      needs.push({
        role: 'setup',
        category: 'Experimental setup',
        label: title.includes('hemoglobin') || title.includes('haemoglobin')
          ? "Sahli's hemoglobinometer comparator & diluting pipette setup"
          : title.includes('blood group')
          ? 'ABO & Rh slide agglutination reference plate'
          : 'Hematological bench setup & endpoint reference',
        rationale:
          'Visual endpoint recognition (color-matching, agglutination clumping, fibrin thread, or ESR meniscus) is essential for lab accuracy.',
        priority: 'essential'
      });
      queries.push(
        title.includes('blood group')
          ? 'ABO blood typing agglutination slide openstax'
          : 'hematology erythrocyte sedimentation sahli tube'
      );
      shouldShow3D = false;
      threeDGuidance =
        'Colorimetric comparator plates, agglutination slide photos, and capillary/Westergren diagrams are clearer than 3D objects.';
    } else if (title.includes('pulse') || title.includes('blood pressure') || title.includes('heart') || title.includes('electrocardiogram') || title.includes('ecg')) {
      needs.push(
        {
          role: 'anatomy',
          category: 'Anatomy',
          label: 'Cardiac chambers, valves & electrical conduction diagram',
          rationale: 'Connects lub-dub valve closure and SA/AV-Purkinje depolarization to clinical measurements.',
          priority: 'essential'
        },
        {
          role: 'instrument',
          category: 'Instrument',
          label: title.includes('ecg')
            ? '12-lead ECG tracing (P-QRS-T complex) & electrode placement'
            : 'Sphygmomanometer cuff & stethoscope auscultation placement',
          rationale: 'Demonstrates proper brachial cuff placement, Korotkoff phases, or P-QRS-T waveform landmarks.',
          priority: 'recommended'
        }
      );
      queries.push('human heart cardiac conduction system', 'ecg p qrs t wave openstax', 'sphygmomanometer stethoscope brachial artery');
      shouldShow3D = true;
    } else {
      needs.push({
        role: 'anatomy',
        category: 'Anatomy',
        label: 'Physiological organ/sensory apparatus diagram',
        rationale: 'Clarifies anatomical pathways and clinical test setup.',
        priority: 'essential'
      });
      queries.push('human physiology sensory cranial nerves openstax');
      shouldShow3D = entry.applicability.requires3dApparatus;
    }
  }

  // 4. BP110P Pharmacognosy I (note: Sem I pharmacognosy / crude drug microscopy)
  else if (subj === 'BP110P' || entry.category === 'Pharmacognosy / Microscopy / Herbarium') {
    if (title.includes('ash') || title.includes('swelling') || title.includes('foaming') || title.includes('moisture')) {
      needs.push(
        {
          role: 'setup',
          category: 'Experimental setup',
          label: title.includes('ash')
            ? 'Silica crucible incineration & desiccator cooling setup'
            : 'Stoppered graduated cylinder swelling/foaming setup',
          rationale: 'Visualizes tared crucible heating, acid-insoluble filtration, or mucilage volume reading.',
          priority: 'essential'
        },
        {
          role: 'specimen',
          category: 'Pharmacognosy',
          label: 'Standard crude drug powder / mucilage specimen',
          rationale: 'Connects physical pharmacognostic parameters to crude drug identity.',
          priority: 'recommended'
        }
      );
      queries.push('porcelain crucible desiccator laboratory', 'plantago ovata seeds mucilage');
      shouldShow3D = false;
      threeDGuidance = '2D setup schematics and crucible/cylinder photographs accurately illustrate pharmacopoeial ash and swelling indices.';
    } else if (title.includes('microscop') || title.includes('stoma') || title.includes('trichome') || title.includes('starch') || title.includes('calcium oxalate') || title.includes('powder')) {
      needs.push(
        {
          role: 'microscope',
          category: 'Pharmacognosy',
          label: 'Diagnostic plant microscopy plate (stomata, trichomes, starch, crystals)',
          rationale: 'Students must identify paracytic/diacytic/anomocytic stomata, covering vs glandular trichomes, and prismatic/raphide crystals.',
          priority: 'essential'
        },
        {
          role: 'specimen',
          category: 'Specimen',
          label: 'Whole crude drug botanical reference specimen',
          rationale: 'Links macroscopic morphology to diagnostic histological elements.',
          priority: 'recommended'
        }
      );
      queries.push('plant stomata trichomes microscopy', 'calcium oxalate crystals starch grains plant microscopy');
      shouldShow3D = false;
      threeDGuidance =
        'Botanical micrographs and labeled cell-structure plates are essential for microscopy; 3D models are optional.';
    } else {
      needs.push(
        {
          role: 'specimen',
          category: 'Pharmacognosy',
          label: 'Authentic crude drug plant / herbarium photographs',
          rationale: 'Macroscopic organoleptic evaluation (leaf venation, bark fractures, rhizome annulations) requires authentic plant specimens.',
          priority: 'essential'
        },
        {
          role: 'microscope',
          category: 'Microscope',
          label: 'Diagnostic TS / powder microscopy reference',
          rationale: 'Supports identity confirmation alongside macroscopic features.',
          priority: 'recommended'
        }
      );
      queries.push('ocimum tenuiflorum tulsi specimen', 'withania somnifera herbarium', 'curcuma longa rhizome specimen');
      shouldShow3D = false;
      threeDGuidance = 'High-resolution herbarium and crude drug photographs are superior to synthetic 3D shapes for organoleptic identification.';
    }
  }

  // 5. BP111P Pharmaceutical Analysis / Limit Tests / Volumetric Titrations
  else if (subj === 'BP111P' || entry.category === 'Analytical / Volumetric / Titration' || entry.category === 'Pharmaceutical Chemistry Synthesis / Limit Tests') {
    if (title.includes('arsenic') || title.includes('gutzeit')) {
      needs.push(
        {
          role: 'setup',
          category: 'Experimental setup',
          label: 'IP/BP Gutzeit Arsenic Limit Test apparatus assembly',
          rationale: 'Shows arsine generator bottle, lead-acetate cotton wool trap, and mercuric chloride test paper clip.',
          priority: 'essential'
        },
        {
          role: 'chemistry',
          category: 'Chemistry',
          label: 'Yellow-brown arsine stain comparison reference',
          rationale: 'Illustrates standard vs test stain intensity interpretation.',
          priority: 'recommended'
        }
      );
      queries.push('gutzeit apparatus arsenic limit test', 'arsenic test flask mercuric chloride paper');
      shouldShow3D = true;
    } else if (title.includes('limit test') || title.includes('nessler')) {
      needs.push(
        {
          role: 'apparatus',
          category: 'Apparatus',
          label: 'Matched pair of 50 mL Nessler cylinders & glass stirring rods',
          rationale: 'Opalescence/turbidity or color intensity must be compared axially/laterally against dark and white backgrounds.',
          priority: 'essential'
        },
        {
          role: 'setup',
          category: 'Experimental setup',
          label: 'Test vs Standard Nessler comparison setup',
          rationale: 'Clearly separates sample tube vs standard ppm control reagent additions.',
          priority: 'recommended'
        }
      );
      queries.push('nessler cylinder limit test comparison', 'analytical laboratory glassware flasks cylinders');
      shouldShow3D = true;
    } else if (title.includes('melting') || title.includes('boiling') || title.includes('purity')) {
      needs.push({
        role: 'setup',
        category: 'Experimental setup',
        label: 'Thiele tube capillary melting/boiling point assembly',
        rationale: 'Illustrates capillary tube attachment to thermometer bulb immersed in liquid paraffin convection loop.',
        priority: 'essential'
      });
      queries.push('thiele tube melting point apparatus diagram');
      shouldShow3D = false;
      threeDGuidance = 'A labeled Thiele tube schematic clearly shows convection heating and thermometer placement.';
    } else {
      needs.push(
        {
          role: 'setup',
          category: 'Experimental setup',
          label: 'Volumetric burette, conical flask & endpoint titration setup',
          rationale: 'Illustrates meniscus reading, indicator endpoint color shift, and white porcelain tile contrast.',
          priority: 'essential'
        },
        {
          role: 'apparatus',
          category: 'Apparatus',
          label: 'Calibrated volumetric flask, pipette & analytical balance',
          rationale: 'Reinforces primary standard preparation and volumetric glassware tolerances.',
          priority: 'recommended'
        }
      );
      queries.push('acid base titration burette conical flask diagram', 'volumetric flask pipette analytical balance');
      shouldShow3D = true;
    }
  }

  // 6. Microbiology
  else if (entry.category === 'Microbiology / Aseptic / Sterilization') {
    needs.push(
      {
        role: 'microscope',
        category: 'Microbiology',
        label: 'Gram staining / bacterial cell wall & morphology plate',
        rationale: 'Contrasts Gram-positive peptidoglycan violet retention vs Gram-negative thin outer-membrane pink counterstain.',
        priority: 'essential'
      },
      {
        role: 'instrument',
        category: 'Instrument',
        label: 'Autoclave / laminar airflow aseptic workbench photo',
        rationale: 'Identifies sterilization gauges, HEPA airflow zones, and aseptic inoculation tools.',
        priority: 'recommended'
      }
    );
    queries.push('gram positive negative bacterial cell wall', 'laboratory autoclave laminar air flow hood');
    shouldShow3D = false;
    threeDGuidance = 'Stained bacterial micrographs and cell-envelope diagrams carry higher diagnostic value than 3D primitives.';
  }

  // 7. Instrumental Analysis & QC
  else if (entry.category === 'Instrumental Analysis') {
    needs.push(
      {
        role: 'qc_instrument',
        category: 'Instrument',
        label: 'Analytical instrument photograph & optical/fluidic schematic',
        rationale: 'Identifies light source, monochromator/column, sample cuvette/injector, and detector readout.',
        priority: 'essential'
      },
      {
        role: 'figure_graph',
        category: 'Experimental setup',
        label: 'Calibration curve / chromatogram / UV spectrum figure',
        rationale: 'Teaches peak retention time, baseline resolution, and Beer-Lambert linearity.',
        priority: 'recommended'
      }
    );
    queries.push('uv vis spectrophotometer optical diagram', 'hplc chromatograph instrument schematic');
    shouldShow3D = entry.applicability.requires3dApparatus;
  }

  // 8. Pharmaceutics Formulation / Industrial Manufacturing
  else if (
    entry.category === 'Pharmaceutics / Formulation & Evaluation' ||
    entry.category === 'Wet-Lab Compounding / Preparation'
  ) {
    const isManufacturing = /tablet|compression|capsule|dissolution|disintegration|friability|hardness|industrial/.test(
      title
    );
    needs.push(
      {
        role: isManufacturing ? 'manufacturing' : 'apparatus',
        category: isManufacturing ? 'Manufacturing equipment' : 'Apparatus',
        label: isManufacturing
          ? 'Pharmaceutical manufacturing / pharmacopoeial QC equipment'
          : 'Formulation bench apparatus & testing setup',
        rationale:
          'Demonstrates working parts (e.g., USP Apparatus I/II basket & paddle, turret punches, or Franz diffusion cell).',
        priority: 'essential'
      },
      {
        role: 'formulation',
        category: 'Pharmaceutical formulation',
        label: 'Dosage form evaluation / product reference',
        rationale: 'Helps students correlate physical defects or release profiles with formulation parameters.',
        priority: 'recommended'
      }
    );
    queries.push(
      isManufacturing
        ? 'usp dissolution apparatus tablet press pharmacy'
        : 'franz diffusion cell pharmaceutics stability'
    );
    shouldShow3D = entry.applicability.requires3dApparatus || isManufacturing;
  }

  // 9. Pharmacology Bioassay / Organ Bath
  else if (entry.category === 'Pharmacology / Bioassay / Virtual Simulation') {
    needs.push(
      {
        role: 'setup',
        category: 'Experimental setup',
        label: 'Isolated organ bath / bioassay kymograph setup diagram',
        rationale: 'Shows aerated physiological salt solution bath, tissue suspension lever, and recorder trace.',
        priority: 'essential'
      },
      {
        role: 'figure_graph',
        category: 'Instrument',
        label: 'Log dose-response curve (DRC) & agonist/antagonist shift figure',
        rationale: 'Clarifies EC50, Emax, competitive Schild shift, and non-competitive depression.',
        priority: 'recommended'
      }
    );
    queries.push('dose response curve pharmacology openstax', 'isolated organ bath bioassay schematic');
    shouldShow3D = false;
    threeDGuidance = 'Annotated dose-response curves and physiological schematics are primary learning visuals for pharmacology bioassays.';
  }

  // Default fallback for any remaining entry
  if (needs.length === 0) {
    needs.push({
      role: 'setup',
      category: 'Experimental setup',
      label: 'Primary apparatus and experimental setup visual',
      rationale: 'Helps orient students to key equipment and procedural steps.',
      priority: 'recommended'
    });
    queries.push('pharmaceutical laboratory glassware setup');
  }

  return {
    practicalCatalogId: entry.id,
    visualRequirementTier: needs.some((n) => n.priority === 'essential')
      ? 'essential_visual'
      : 'recommended_visual',
    needs,
    recommendedSearchQueries: queries,
    shouldShow3D,
    threeDGuidance,
    expectedVisualNote: `Genuine visual coverage requires ${needs.map((n) => n.label).join('; ')}.`
  };
}

const PROFILE_CACHE: Record<string, PracticalVisualRequirementProfile> = {};

export function getPracticalVisualRequirement(
  entryOrId: PracticalCatalogEntry | string
): PracticalVisualRequirementProfile {
  const entry =
    typeof entryOrId === 'string'
      ? PRACTICAL_CATALOG_ENTRIES.find(
          (e) =>
            e.id === entryOrId ||
            e.existingExperimentId === entryOrId ||
            e.preservedIds.includes(entryOrId)
        )
      : entryOrId;

  if (!entry) {
    return {
      practicalCatalogId: typeof entryOrId === 'string' ? entryOrId : 'unknown',
      visualRequirementTier: 'recommended_visual',
      needs: [],
      recommendedSearchQueries: ['pharmaceutical laboratory apparatus'],
      shouldShow3D: false,
      threeDGuidance: 'Inspect practical metadata before attaching 3D models.',
      expectedVisualNote: 'Unmapped practical slot.'
    };
  }

  if (!PROFILE_CACHE[entry.id]) {
    PROFILE_CACHE[entry.id] = buildProfileForEntry(entry);
  }
  return PROFILE_CACHE[entry.id];
}

export function getAllPracticalVisualRequirements(): Record<
  string,
  PracticalVisualRequirementProfile
> {
  const map: Record<string, PracticalVisualRequirementProfile> = {};
  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    map[entry.id] = getPracticalVisualRequirement(entry);
  }
  return map;
}
