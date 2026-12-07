import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const chapters = [1, 2, 3];
const errors = [];
const warnings = [];
const seenSectionIds = new Set();
const seenTopicIds = new Set();
const seenMajorIds = new Set();

// Check for actual TCVN3 / VNI mojibake characters (excluding valid Vietnamese Latin-1 accents)
const mojibakeRegex = /[§®µ¶·¸¹»¼½¾ÆÇËÎÏÑÖ×ØÛÜÞßªº«¬]/;

const stats = [];

for (const ch of chapters) {
  const theoryPath = path.join(rootDir, 'src', 'data', 'theory', `theory_c${ch}.json`);
  const quizPath = path.join(rootDir, 'src', 'data', `chuong${ch}.json`);

  if (!fs.existsSync(theoryPath)) {
    errors.push(`Missing file: ${theoryPath}`);
    continue;
  }

  let theory;
  try {
    const raw = fs.readFileSync(theoryPath, 'utf8');
    if (mojibakeRegex.test(raw)) {
      const m = raw.match(mojibakeRegex);
      errors.push(`theory_c${ch}.json contains suspicious mojibake character: "${m[0]}"`);
    }
    theory = JSON.parse(raw);
  } catch (err) {
    errors.push(`JSON parse error in theory_c${ch}.json: ${err.message}`);
    continue;
  }

  const quiz = JSON.parse(fs.readFileSync(quizPath, 'utf8'));
  const quizSectionIds = new Set(quiz.map((q) => q.sectionId));
  const theorySectionIds = new Set();

  // Level 1 validation
  if (theory.chapter !== ch) {
    errors.push(`theory_c${ch}.json: chapter=${theory.chapter}, expected ${ch}`);
  }
  for (const field of ['title', 'period']) {
    if (typeof theory[field] !== 'string' || !theory[field].trim()) {
      errors.push(`theory_c${ch}.json: missing or empty "${field}"`);
    }
  }
  if (!Array.isArray(theory.overview) || theory.overview.length < 3 || theory.overview.length > 5) {
    errors.push(`theory_c${ch}.json: overview should be an array of 3-4 strings (got ${theory.overview?.length})`);
  }
  if (!Array.isArray(theory.majorSections) || theory.majorSections.length === 0) {
    errors.push(`theory_c${ch}.json: majorSections must be a non-empty array`);
    continue;
  }

  let majorCount = 0;
  let sectionCount = 0;
  let topicCount = 0;
  let keyPointCount = 0;
  let quoteCount = 0;
  let examTipCount = 0;

  // Level 2 validation
  for (const major of theory.majorSections) {
    majorCount += 1;
    if (typeof major.id !== 'string' || !major.id.trim()) {
      errors.push(`theory_c${ch}.json: majorSection missing id`);
    } else if (seenMajorIds.has(major.id)) {
      errors.push(`Duplicate majorSection.id: "${major.id}"`);
    } else {
      seenMajorIds.add(major.id);
    }

    if (typeof major.title !== 'string' || !major.title.trim()) {
      errors.push(`theory_c${ch}.json [${major.id}]: missing majorSection title`);
    }
    if (typeof major.summary !== 'string' || !major.summary.trim()) {
      errors.push(`theory_c${ch}.json [${major.id}]: missing majorSection summary`);
    }
    if (!Array.isArray(major.sections) || major.sections.length === 0) {
      errors.push(`theory_c${ch}.json [${major.id}]: sections must be a non-empty array`);
      continue;
    }

    // Level 3 validation
    for (const sec of major.sections) {
      sectionCount += 1;
      if (typeof sec.sectionId !== 'string' || !sec.sectionId.trim()) {
        errors.push(`theory_c${ch}.json [${major.id}]: section missing sectionId`);
      } else {
        theorySectionIds.add(sec.sectionId);
        if (seenSectionIds.has(sec.sectionId)) {
          errors.push(`Duplicate sectionId: "${sec.sectionId}"`);
        } else {
          seenSectionIds.add(sec.sectionId);
        }
      }

      if (typeof sec.sectionTitle !== 'string' || !sec.sectionTitle.trim()) {
        errors.push(`theory_c${ch}.json [${sec.sectionId}]: missing sectionTitle`);
      }
      if (typeof sec.summary !== 'string' || !sec.summary.trim()) {
        errors.push(`theory_c${ch}.json [${sec.sectionId}]: missing section summary`);
      }
      if (!Array.isArray(sec.topics) || sec.topics.length === 0) {
        errors.push(`theory_c${ch}.json [${sec.sectionId}]: topics must be a non-empty array`);
        continue;
      }

      // Level 4 validation
      for (const topic of sec.topics) {
        topicCount += 1;
        if (typeof topic.id !== 'string' || !topic.id.trim()) {
          errors.push(`theory_c${ch}.json [${sec.sectionId}]: topic missing id`);
        } else if (seenTopicIds.has(topic.id)) {
          errors.push(`Duplicate topic.id: "${topic.id}"`);
        } else {
          seenTopicIds.add(topic.id);
        }

        if (typeof topic.heading !== 'string' || !topic.heading.trim()) {
          errors.push(`theory_c${ch}.json [${topic.id}]: missing heading`);
        }
        if (typeof topic.timeline !== 'string' || !topic.timeline.trim()) {
          errors.push(`theory_c${ch}.json [${topic.id}]: timeline must be a non-empty string`);
        }
        if (!Array.isArray(topic.keyPoints) || topic.keyPoints.length === 0) {
          errors.push(`theory_c${ch}.json [${topic.id}]: keyPoints must be a non-empty array`);
        } else {
          keyPointCount += topic.keyPoints.length;
        }
        if (!Array.isArray(topic.quotes)) {
          errors.push(`theory_c${ch}.json [${topic.id}]: quotes must be an array`);
        } else {
          quoteCount += topic.quotes.length;
        }
        if (!Array.isArray(topic.examTips) || topic.examTips.length === 0) {
          warnings.push(`theory_c${ch}.json [${topic.id}]: examTips is empty`);
        } else {
          examTipCount += topic.examTips.length;
        }
      }
    }
  }

  // Exact 1-to-1 sectionId match check with quiz JSON
  for (const qSec of quizSectionIds) {
    if (!theorySectionIds.has(qSec)) {
      errors.push(`Chapter ${ch}: quiz sectionId "${qSec}" is MISSING in theory_c${ch}.json`);
    }
  }
  for (const tSec of theorySectionIds) {
    if (!quizSectionIds.has(tSec)) {
      errors.push(`Chapter ${ch}: theory sectionId "${tSec}" does NOT exist in chuong${ch}.json`);
    }
  }

  stats.push({
    chapter: ch,
    majorCount,
    sectionCount,
    topicCount,
    keyPointCount,
    quoteCount,
    examTipCount,
    sectionIds: Array.from(theorySectionIds),
  });
}

console.log('=== THEORY DATASET VALIDATION REPORT ===');
console.table(
  stats.map(({ sectionIds, ...rest }) => ({
    ...rest,
    sectionsList: sectionIds.join(', '),
  }))
);

const totals = stats.reduce(
  (acc, s) => ({
    majorCount: acc.majorCount + s.majorCount,
    sectionCount: acc.sectionCount + s.sectionCount,
    topicCount: acc.topicCount + s.topicCount,
    keyPointCount: acc.keyPointCount + s.keyPointCount,
    quoteCount: acc.quoteCount + s.quoteCount,
    examTipCount: acc.examTipCount + s.examTipCount,
  }),
  {
    majorCount: 0,
    sectionCount: 0,
    topicCount: 0,
    keyPointCount: 0,
    quoteCount: 0,
    examTipCount: 0,
  }
);
console.log('TOTALS:', totals);

if (warnings.length > 0) {
  console.log(`\nWARNINGS (${warnings.length}):`);
  for (const w of warnings) console.log('  - ' + w);
}

if (errors.length > 0) {
  console.error(`\nERRORS (${errors.length}):`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

console.log('\nPASS: 0 errors! 100% 4-level schema valid and exact 1-to-1 sectionId match with chuong1/2/3.json.');
