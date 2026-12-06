// /**
//  * TEMPORARY MOCK DATA for the Pass/Fail Result Management UI.
//  *
//  * The backend has no result endpoints yet. This file only generates seed data;
//  * it is consumed solely by `api/results.api.ts`. When real endpoints exist,
//  * delete this file and replace the function bodies in `results.api.ts`.
//  * No component imports from here.
//  */
// import type { ResultStatus, SemesterResultStatus } from "../types/result.types";

// export interface MockBatch {
//   id: string;
//   name: string;
//   entryYear: number;
//   /** semester currently running for this batch (earlier ones are closed) */
//   activeSemester: number;
// }

// export interface MockSection {
//   id: string;
//   batchId: string;
//   name: string;
// }

// export interface MockSemester {
//   id: string;
//   batchId: string;
//   number: number;
//   status: SemesterResultStatus;
//   sessionName: string;
// }

// export interface MockCourse {
//   id: string;
//   semesterId: string;
//   code: string;
//   name: string;
//   creditHours: number;
// }

// export interface MockStudent {
//   id: string;
//   sectionId: string;
//   batchId: string;
//   name: string;
//   registrationNo: string;
// }

// const BATCHES: MockBatch[] = [
//   { id: "batch-2022", name: "LLB 2022", entryYear: 2022, activeSemester: 5 },
//   { id: "batch-2023", name: "LLB 2023", entryYear: 2023, activeSemester: 3 },
// ];

// const SECTION_NAMES = ["A", "B"];
// const STUDENTS_PER_SECTION = 8;
// const COURSES_PER_SEMESTER = 4;

// const COURSE_NAMES = [
//   "Constitutional Law",
//   "Law of Contract",
//   "Criminal Law",
//   "Law of Torts",
//   "Jurisprudence",
//   "Property Law",
//   "Family Law",
//   "Company Law",
//   "Evidence Law",
//   "Civil Procedure",
//   "Islamic Law",
//   "International Law",
//   "Labour Law",
//   "Tax Law",
//   "Legal Writing",
//   "Administrative Law",
// ];

// const FIRST_NAMES = [
//   "Ayesha",
//   "Bilal",
//   "Hamza",
//   "Fatima",
//   "Usman",
//   "Zainab",
//   "Ali",
//   "Maryam",
//   "Hassan",
//   "Sana",
//   "Omar",
//   "Hira",
//   "Talha",
//   "Noor",
//   "Saad",
//   "Iqra",
// ];

// const LAST_NAMES = [
//   "Khan",
//   "Ahmed",
//   "Malik",
//   "Sheikh",
//   "Raza",
//   "Butt",
//   "Qureshi",
//   "Chaudhry",
//   "Siddiqui",
//   "Mirza",
// ];

// // Small deterministic PRNG so seed data is stable between reloads.
// function mulberry32(seed: number) {
//   let a = seed;
//   return () => {
//     a |= 0;
//     a = (a + 0x6d2b79f5) | 0;
//     let t = Math.imul(a ^ (a >>> 15), 1 | a);
//     t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
//     return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
//   };
// }

// function buildSeed() {
//   const rand = mulberry32(2026);
//   const batches = BATCHES;
//   const sections: MockSection[] = [];
//   const semesters: MockSemester[] = [];
//   const courses: MockCourse[] = [];
//   const students: MockStudent[] = [];

//   let courseCursor = 0;
//   let studentCursor = 0;

//   for (const batch of batches) {
//     SECTION_NAMES.forEach((name) => {
//       const section: MockSection = {
//         id: `${batch.id}-sec-${name}`,
//         batchId: batch.id,
//         name: `Section ${name}`,
//       };
//       sections.push(section);
//       for (let i = 1; i <= STUDENTS_PER_SECTION; i += 1) {
//         const first = FIRST_NAMES[(studentCursor * 7) % FIRST_NAMES.length];
//         const last = LAST_NAMES[(studentCursor * 3) % LAST_NAMES.length];
//         students.push({
//           id: `${section.id}-stu-${i}`,
//           sectionId: section.id,
//           batchId: batch.id,
//           name: `${first} ${last}`,
//           registrationNo: `${batch.entryYear}-LLB-${name}${String(i).padStart(3, "0")}`,
//         });
//         studentCursor += 1;
//       }
//     });

//     for (let n = 1; n <= batch.activeSemester; n += 1) {
//       const semester: MockSemester = {
//         id: `${batch.id}-sem-${n}`,
//         batchId: batch.id,
//         number: n,
//         status: n === batch.activeSemester ? "active" : "closed",
//         sessionName: `${batch.entryYear + Math.floor((n - 1) / 2)}-${
//           batch.entryYear + Math.floor((n - 1) / 2) + 1
//         } ${n % 2 === 1 ? "Fall" : "Spring"}`,
//       };
//       semesters.push(semester);
//       for (let c = 1; c <= COURSES_PER_SEMESTER; c += 1) {
//         courses.push({
//           id: `${semester.id}-course-${c}`,
//           semesterId: semester.id,
//           code: `LAW-${n}0${c}`,
//           name: COURSE_NAMES[courseCursor % COURSE_NAMES.length],
//           creditHours: c % 2 === 0 ? 2 : 3,
//         });
//         courseCursor += 1;
//       }
//     }
//   }

//   // Seed results: closed semesters fully submitted; active semester partially.
//   const results: { key: string; studentId: string; result: ResultStatus }[] =
//     [];
//   const submitted: { key: string; at: string }[] = [];

//   for (const section of sections) {
//     const sectionStudents = students.filter((s) => s.sectionId === section.id);
//     const sectionSemesters = semesters.filter(
//       (s) => s.batchId === section.batchId,
//     );
//     for (const semester of sectionSemesters) {
//       const semesterCourses = courses.filter(
//         (c) => c.semesterId === semester.id,
//       );
//       semesterCourses.forEach((course, index) => {
//         const isActive = semester.status === "active";
//         // active semester: only first course (batch 2022: first two) is submitted
//         const submittedInActive =
//           index < (section.batchId === "batch-2022" ? 2 : 1);
//         if (isActive && !submittedInActive) return;
//         const key = resultKey(section.id, semester.id, course.id);
//         submitted.push({ key, at: new Date(2026, 10, 20 + index).toISOString() });
//         for (const student of sectionStudents) {
//           results.push({
//             key,
//             studentId: student.id,
//             result: rand() < 0.85 ? "pass" : "fail",
//           });
//         }
//       });
//     }
//   }

//   return { batches, sections, semesters, courses, students, results, submitted };
// }

// export function resultKey(
//   sectionId: string,
//   semesterId: string,
//   courseId: string,
// ) {
//   return `${sectionId}|${semesterId}|${courseId}`;
// }

// export const resultsSeed = buildSeed();