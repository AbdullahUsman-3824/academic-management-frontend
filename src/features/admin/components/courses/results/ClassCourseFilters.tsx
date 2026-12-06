// import type { ClassCourseSelection } from "./useClassCourseSelection";

// type Props = {
//   selection: ClassCourseSelection;
//   /** prefix course options with ✓ / ○ so pending courses are easy to spot */
//   showCourseStatus?: boolean;
// };

// /** Batch · Semester · Section · Course dropdowns (dependent, in that order). */
// export default function ClassCourseFilters({
//   selection: s,
//   showCourseStatus = false,
// }: Props) {
//   const noBatch = !s.batchId;
//   return (
//     <div className="result-filters">
//       <label className="result-filter">
//         <span>Batch</span>
//         <select
//           className="select"
//           value={s.batchId}
//           onChange={(e) => s.setBatch(e.target.value)}
//           disabled={s.batchesQuery.isLoading || s.batches.length === 0}
//           aria-busy={s.batchesQuery.isLoading}
//         >
//           <option value="" disabled>
//             {s.batchesQuery.isLoading ? "Loading batches…" : "Select batch"}
//           </option>
//           {s.batches.map((b) => (
//             <option key={b.id} value={b.id}>
//               {b.name}
//             </option>
//           ))}
//         </select>
//       </label>

//       <label className="result-filter">
//         <span>Semester</span>
//         <select
//           className="select"
//           value={s.semesterId}
//           onChange={(e) => s.setSemester(e.target.value)}
//           disabled={noBatch || s.semestersQuery.isLoading}
//           aria-busy={s.semestersQuery.isLoading}
//         >
//           <option value="" disabled>
//             {noBatch ? "Select a batch first" : "Select semester"}
//           </option>
//           {s.semesters.map((sem) => (
//             <option key={sem.id} value={sem.id}>
//               {sem.label} ({sem.status === "active" ? "Active" : "Closed"})
//             </option>
//           ))}
//         </select>
//       </label>

//       <label className="result-filter">
//         <span>Section</span>
//         <select
//           className="select"
//           value={s.sectionId}
//           onChange={(e) => s.setSection(e.target.value)}
//           disabled={noBatch || s.sectionsQuery.isLoading}
//           aria-busy={s.sectionsQuery.isLoading}
//         >
//           <option value="" disabled>
//             {noBatch ? "Select a batch first" : "Select section"}
//           </option>
//           {s.sections.map((sec) => (
//             <option key={sec.id} value={sec.id}>
//               {sec.name}
//             </option>
//           ))}
//         </select>
//       </label>

//       <label className="result-filter">
//         <span>Course</span>
//         <select
//           className="select"
//           value={s.courseId}
//           onChange={(e) => s.setCourse(e.target.value)}
//           disabled={!s.classKey || s.classCoursesQuery.isLoading}
//           aria-busy={s.classCoursesQuery.isLoading}
//         >
//           <option value="" disabled>
//             {!s.classKey
//               ? "Select a class first"
//               : s.classCoursesQuery.isLoading
//                 ? "Loading courses…"
//                 : s.courses.length === 0
//                   ? "No courses for this class"
//                   : "Select course"}
//           </option>
//           {s.courses.map((c) => (
//             <option key={c.courseId} value={c.courseId}>
//               {showCourseStatus ? (c.submitted ? "✓ " : "○ ") : ""}
//               {c.code} · {c.name}
//             </option>
//           ))}
//         </select>
//       </label>
//     </div>
//   );
// }