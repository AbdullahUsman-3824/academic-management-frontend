// import { useState } from "react";
// import {
//   useClassCourses,
//   useResultBatches,
//   useResultSections,
//   useResultSemesters,
// } from "../../../hooks/useResultQueries";
// import type { ClassKey, CourseKey } from "../../../types/result.types";

// /**
//  * Cascading Batch → Semester / Section → Course selection shared by
//  * "Manage Results" and "Course-wise History".
//  *
//  * Only the user's explicit picks are stored; semester/section/course fall back
//  * to a sensible default (active semester, first section) while any stale pick
//  * is ignored, so no effects are needed to keep the dropdowns consistent.
//  */
// export function useClassCourseSelection() {
//   const [batchId, setBatchId] = useState("");
//   const [semesterPick, setSemesterPick] = useState("");
//   const [sectionPick, setSectionPick] = useState("");
//   const [coursePick, setCoursePick] = useState("");

//   const batchesQuery = useResultBatches();
//   const semestersQuery = useResultSemesters(batchId || null);
//   const sectionsQuery = useResultSections(batchId || null);

//   const batches = batchesQuery.data ?? [];
//   const semesters = semestersQuery.data ?? [];
//   const sections = sectionsQuery.data ?? [];

//   const semesterId = semesters.some((s) => s.id === semesterPick)
//     ? semesterPick
//     : (semesters.find((s) => s.status === "active") ??
//         semesters[semesters.length - 1])?.id ?? "";
//   const sectionId = sections.some((s) => s.id === sectionPick)
//     ? sectionPick
//     : (sections[0]?.id ?? "");

//   const classKey: ClassKey | null =
//     batchId && semesterId && sectionId ? { batchId, semesterId, sectionId } : null;
//   const classCoursesQuery = useClassCourses(classKey);
//   const courses = classCoursesQuery.data?.courses ?? [];

//   const courseId = courses.some((c) => c.courseId === coursePick)
//     ? coursePick
//     : "";
//   const courseKey: CourseKey | null =
//     classKey && courseId ? { ...classKey, courseId } : null;

//   return {
//     batchId,
//     semesterId,
//     sectionId,
//     courseId,
//     classKey,
//     courseKey,
//     batches,
//     semesters,
//     sections,
//     courses,
//     selectedSemester: semesters.find((s) => s.id === semesterId) ?? null,
//     batchesQuery,
//     semestersQuery,
//     sectionsQuery,
//     classCoursesQuery,
//     setBatch: (id: string) => {
//       setBatchId(id);
//       setSemesterPick("");
//       setSectionPick("");
//       setCoursePick("");
//     },
//     setSemester: (id: string) => {
//       setSemesterPick(id);
//       setCoursePick("");
//     },
//     setSection: (id: string) => {
//       setSectionPick(id);
//       setCoursePick("");
//     },
//     setCourse: setCoursePick,
//   };
// }

// export type ClassCourseSelection = ReturnType<typeof useClassCourseSelection>;