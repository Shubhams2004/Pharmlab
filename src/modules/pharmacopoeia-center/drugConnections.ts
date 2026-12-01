import { SYLLABUS_COURSES, SyllabusCourse } from '../../data/bpharmSem1Syllabus';
import {
  APPARATUS_PROFILES,
  ApparatusExplorationProfile,
  EXPERIMENT_CATALOG,
  ExperimentCatalogEntry
} from '../assets-3d/experimentCatalog';
import { getExperimentById as getInteractiveExperimentById } from '../interactive-experiments/experiments';
import { ExperimentDefinition } from '../interactive-experiments/types';
import { OFFICIAL_BPHARM_SEM1_SYLLABUS_ID } from '../study-mode/syllabusBridge';
import { DrugAnalyticalMethod, DrugRecord } from './types';

export interface DrugExperimentChainLink {
  id: string;
  drugName: string;
  methodName: string;
  technique: string;
  instrumentName?: string;
  apparatusId?: string;
  experimentTitle?: string;
  experimentModuleId?: string;
  experimentTab?: string;
  interactiveSimId?: string;
  interactiveSimTitle?: string;
  calculationFormula?: string;
  academicSubjectCode?: string;
  academicTopicTitle?: string;
  studyTopicId?: string;
  syllabusCourseCode?: string;
  recommendedTextbookTitle?: string;
}

export interface DrugCourseMatch {
  courseCode: string;
  courseTitle: string;
  unitLabel: string;
  topicTitle: string;
  topicId?: string;
  syllabusId: string;
  matchedInSyllabus: boolean;
}

/**
 * Resolves full cross-module chains:
 * Drug -> Analytical Method -> Instrument -> Lab Experiment / Simulation -> Calculation -> Academic Topic -> Reference Book
 */
export function resolveDrugLearningChains(drug: DrugRecord): {
  chains: DrugExperimentChainLink[];
  matchedCourses: DrugCourseMatch[];
  instruments: ApparatusExplorationProfile[];
  labExperiments: ExperimentCatalogEntry[];
  interactiveSims: ExperimentDefinition[];
} {
  const chains: DrugExperimentChainLink[] = [];
  const instrumentSet = new Map<string, ApparatusExplorationProfile>();
  const labExpSet = new Map<string, ExperimentCatalogEntry>();
  const simSet = new Map<string, ExperimentDefinition>();

  const primaryConn = drug.academicConnections[0];

  const registerApparatus = (appId?: string) => {
    if (!appId) return undefined;
    const prof = APPARATUS_PROFILES[appId];
    if (prof) instrumentSet.set(prof.id, prof);
    return prof;
  };

  const registerLabExp = (expId?: string) => {
    if (!expId) return undefined;
    const exp = EXPERIMENT_CATALOG[expId];
    if (exp) labExpSet.set(exp.id, exp);
    return exp;
  };

  const registerSim = (simId?: string) => {
    if (!simId) return undefined;
    const sim = getInteractiveExperimentById(simId);
    if (sim) simSet.set(sim.id, sim);
    return sim;
  };

  const addMethodChain = (m: DrugAnalyticalMethod) => {
    const app = registerApparatus(m.apparatusId || primaryConn?.apparatusId);
    const labExp = registerLabExp(m.relatedExperimentId || primaryConn?.experimentId);
    const sim = registerSim(m.relatedInteractiveSimId || primaryConn?.interactiveSimId);

    chains.push({
      id: `chain_${drug.id}_${m.id}`,
      drugName: drug.genericName,
      methodName: m.methodName,
      technique: m.technique,
      instrumentName: app?.name || m.instrument,
      apparatusId: app?.id,
      experimentTitle: labExp?.title || sim?.title,
      experimentModuleId: labExp?.moduleId,
      experimentTab: labExp?.tab,
      interactiveSimId: sim?.id,
      interactiveSimTitle: sim?.shortTitle || sim?.title,
      calculationFormula: m.calculations || drug.calculations[0],
      academicSubjectCode: primaryConn?.subjectCode,
      academicTopicTitle: primaryConn?.topicTitle,
      studyTopicId: primaryConn?.topicId,
      syllabusCourseCode: primaryConn?.subjectCode,
      recommendedTextbookTitle: primaryConn?.recommendedTextbookTitle || m.sourceReferences[0]
    });
  };

  for (const m of drug.analyticalMethods) {
    addMethodChain(m);
  }

  // Ensure academic connections without explicit method rows still surface linked experiments/simulations
  for (const conn of drug.academicConnections) {
    registerApparatus(conn.apparatusId);
    const labExp = registerLabExp(conn.experimentId);
    const sim = registerSim(conn.interactiveSimId);
    if (chains.length === 0 && (labExp || sim)) {
      chains.push({
        id: `chain_${drug.id}_${conn.subjectCode}_${conn.topicTitle}`,
        drugName: drug.genericName,
        methodName: conn.topicTitle,
        technique: 'Laboratory Practical',
        instrumentName: conn.apparatusId ? APPARATUS_PROFILES[conn.apparatusId]?.name : undefined,
        apparatusId: conn.apparatusId,
        experimentTitle: labExp?.title || sim?.title,
        experimentModuleId: labExp?.moduleId,
        experimentTab: labExp?.tab,
        interactiveSimId: sim?.id,
        interactiveSimTitle: sim?.shortTitle || sim?.title,
        calculationFormula: drug.calculations[0],
        academicSubjectCode: conn.subjectCode,
        academicTopicTitle: conn.topicTitle,
        studyTopicId: conn.topicId,
        syllabusCourseCode: conn.subjectCode,
        recommendedTextbookTitle: conn.recommendedTextbookTitle
      });
    }
  }

  // Match against official B.Pharm Sem I syllabus courses
  const matchedCourses: DrugCourseMatch[] = drug.academicConnections.map((conn) => {
    const foundCourse: SyllabusCourse | undefined = SYLLABUS_COURSES.find(
      (c) => c.courseCode.toUpperCase() === conn.subjectCode.toUpperCase()
    );
    return {
      courseCode: conn.subjectCode,
      courseTitle: foundCourse?.courseTitle || conn.subjectTitle,
      unitLabel: conn.unitLabel,
      topicTitle: conn.topicTitle,
      topicId: conn.topicId,
      syllabusId: OFFICIAL_BPHARM_SEM1_SYLLABUS_ID,
      matchedInSyllabus: Boolean(foundCourse)
    };
  });

  return {
    chains,
    matchedCourses,
    instruments: Array.from(instrumentSet.values()),
    labExperiments: Array.from(labExpSet.values()),
    interactiveSims: Array.from(simSet.values())
  };
}
