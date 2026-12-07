import theoryC1 from './theory_c1.json';
import theoryC2 from './theory_c2.json';
import theoryC3 from './theory_c3.json';

export const allTheoryChapters = [theoryC1, theoryC2, theoryC3];

export const theoryByChapter = {
  1: theoryC1,
  2: theoryC2,
  3: theoryC3,
};

/**
 * Danh sách phẳng toàn bộ mục nhỏ (Level 3) kèm ngữ cảnh chương & mục lớn,
 * khớp 1-1 với `sectionId` trong bộ câu hỏi trắc nghiệm (`src/data/chuong*.json`).
 */
export const allTheorySections = allTheoryChapters.flatMap((chap) =>
  chap.majorSections.flatMap((major) =>
    major.sections.map((section) => ({
      chapter: chap.chapter,
      chapterTitle: chap.title,
      period: chap.period,
      majorSectionId: major.id,
      majorSectionTitle: major.title,
      majorSectionSummary: major.summary,
      ...section,
    }))
  )
);

/**
 * Tra cứu nhanh mục lý thuyết theo `sectionId` (VD: "1.1.1", "2.2.1", "3.4").
 */
export const theorySectionMap = new Map(
  allTheorySections.map((sec) => [sec.sectionId, sec])
);

/**
 * Tra cứu nhanh đơn vị kiến thức chi tiết (Level 4) theo `topic.id`.
 */
export const theoryTopicMap = new Map(
  allTheorySections.flatMap((sec) =>
    sec.topics.map((topic) => [
      topic.id,
      {
        chapter: sec.chapter,
        chapterTitle: sec.chapterTitle,
        majorSectionId: sec.majorSectionId,
        majorSectionTitle: sec.majorSectionTitle,
        sectionId: sec.sectionId,
        sectionTitle: sec.sectionTitle,
        ...topic,
      },
    ])
  )
);

export function getTheoryByChapter(chapterNum) {
  return theoryByChapter[Number(chapterNum)] || null;
}

export function getTheoryBySection(sectionId) {
  return theorySectionMap.get(String(sectionId)) || null;
}

export function getTheoryStats() {
  const perChapter = allTheoryChapters.map((chap) => {
    const majorCount = chap.majorSections.length;
    let sectionCount = 0;
    let topicCount = 0;
    let keyPointCount = 0;
    let quoteCount = 0;
    let examTipCount = 0;

    for (const major of chap.majorSections) {
      sectionCount += major.sections.length;
      for (const sec of major.sections) {
        topicCount += sec.topics.length;
        for (const topic of sec.topics) {
          keyPointCount += topic.keyPoints?.length || 0;
          quoteCount += topic.quotes?.length || 0;
          examTipCount += topic.examTips?.length || 0;
        }
      }
    }

    return {
      chapter: chap.chapter,
      title: chap.title,
      period: chap.period,
      majorCount,
      sectionCount,
      topicCount,
      keyPointCount,
      quoteCount,
      examTipCount,
    };
  });

  const totals = perChapter.reduce(
    (acc, item) => ({
      chapters: acc.chapters + 1,
      majorCount: acc.majorCount + item.majorCount,
      sectionCount: acc.sectionCount + item.sectionCount,
      topicCount: acc.topicCount + item.topicCount,
      keyPointCount: acc.keyPointCount + item.keyPointCount,
      quoteCount: acc.quoteCount + item.quoteCount,
      examTipCount: acc.examTipCount + item.examTipCount,
    }),
    {
      chapters: 0,
      majorCount: 0,
      sectionCount: 0,
      topicCount: 0,
      keyPointCount: 0,
      quoteCount: 0,
      examTipCount: 0,
    }
  );

  return { perChapter, totals };
}

export { theoryC1, theoryC2, theoryC3 };
export default allTheoryChapters;
