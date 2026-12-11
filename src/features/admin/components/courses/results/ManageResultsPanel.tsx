// import { useCallback, useState } from "react";
// import {
//   useCourseResults,
//   useSaveCourseResults,
// } from "../../../hooks/useResultQueries";
// import type {
//   CourseKey,
//   CourseResultsResponse,
//   ResultStatus,
// } from "../../../types/result.types";
// import ClassCourseFilters from "./ClassCourseFilters";
// import { SemesterStateBadge, SubmissionBadge } from "./ResultBadges";
// import ResultNotice, { type NoticeState } from "./ResultNotice";
// import { useClassCourseSelection } from "./useClassCourseSelection";

// const errorMessage = (error: unknown, fallback: string) =>
//   error instanceof Error ? error.message : fallback;

// export default function ManageResultsPanel({
//   onPreviewHistory,
// }: {
//   onPreviewHistory: () => void;
// }) {
//   const selection = useClassCourseSelection();
//   const [notice, setNotice] = useState<NoticeState | null>(null);
//   const dismissNotice = useCallback(() => setNotice(null), []);
//   const { classKey, courseKey, classCoursesQuery, selectedSemester } = selection;
//   const classData = classCoursesQuery.data;

//   return (
//     <>
//       <div className="card-head" style={{ alignItems: "flex-end" }}>
//         <div style={{ flex: 1, minWidth: 0 }}>
//           <ClassCourseFilters selection={selection} showCourseStatus />
//         </div>
//         <button
//           type="button"
//           className="btn secondary"
//           onClick={onPreviewHistory}
//         >
//           Preview Results History
//         </button>
//       </div>

//       <ResultNotice notice={notice} onDismiss={dismissNotice} />

//       {selection.batchesQuery.isError && (
//         <ErrorBlock
//           message={errorMessage(selection.batchesQuery.error, "Unable to load batches.")}
//           onRetry={() => selection.batchesQuery.refetch()}
//         />
//       )}

//       {!selection.batchId && !selection.batchesQuery.isLoading && (
//         <div className="card-body meta">
//           Select a batch to start entering results.
//         </div>
//       )}

//       {classKey && classCoursesQuery.isLoading && (
//         <div className="card-body meta">Loading courses…</div>
//       )}
//       {classCoursesQuery.isError && (
//         <ErrorBlock
//           message={errorMessage(classCoursesQuery.error, "Unable to load courses.")}
//           onRetry={() => classCoursesQuery.refetch()}
//         />
//       )}

//       {classData && selectedSemester && (
//         <>
//           <div
//             className="card-head"
//             style={{ borderBottom: "1px solid var(--line)" }}
//           >
//             <div className="result-summary">
//               <SemesterStateBadge status={classData.semesterStatus} />
//               <span className="meta">{selectedSemester.sessionName}</span>
//               <SubmissionBadge
//                 done={classData.semesterComplete}
//                 doneLabel="Semester results complete"
//                 pendingLabel="Semester results incomplete"
//               />
//               <span className="meta">
//                 {classData.submittedCount} of {classData.totalCount} courses
//                 submitted
//               </span>
//             </div>
//           </div>

//           <div className="table-scroll">
//             <table>
//               <thead>
//                 <tr>
//                   <th>Course</th>
//                   <th>Code</th>
//                   <th>Credit Hours</th>
//                   <th>Result Status</th>
//                   <th></th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {classData.courses.map((course) => (
//                   <tr
//                     key={course.courseId}
//                     className={
//                       course.courseId === selection.courseId
//                         ? "result-row--selected"
//                         : undefined
//                     }
//                   >
//                     <td className="subj-title">{course.name}</td>
//                     <td>{course.code}</td>
//                     <td>{course.creditHours}</td>
//                     <td>
//                       <SubmissionBadge done={course.submitted} />
//                     </td>
//                     <td>
//                       <button
//                         type="button"
//                         className="btn secondary"
//                         style={{ padding: "4px 10px", fontSize: 12 }}
//                         onClick={() => selection.setCourse(course.courseId)}
//                       >
//                         {classData.semesterStatus !== "active"
//                           ? "View"
//                           : course.submitted
//                             ? "Edit"
//                             : "Enter results"}
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//                 {classData.courses.length === 0 && (
//                   <tr>
//                     <td
//                       colSpan={5}
//                       style={{
//                         textAlign: "center",
//                         color: "var(--ink-faint)",
//                         padding: 32,
//                       }}
//                     >
//                       No courses are allocated to this class.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </>
//       )}

//       {courseKey && (
//         <CourseResultEntry
//           key={`${courseKey.sectionId}:${courseKey.semesterId}:${courseKey.courseId}`}
//           courseKey={courseKey}
//           onNotify={setNotice}
//         />
//       )}
//     </>
//   );
// }

// function CourseResultEntry({
//   courseKey,
//   onNotify,
// }: {
//   courseKey: CourseKey;
//   onNotify: (notice: NoticeState) => void;
// }) {
//   const query = useCourseResults(courseKey);

//   if (query.isLoading) {
//     return <div className="card-body meta">Loading students…</div>;
//   }
//   if (query.isError || !query.data) {
//     return (
//       <ErrorBlock
//         message={errorMessage(query.error, "Unable to load students.")}
//         onRetry={() => query.refetch()}
//       />
//     );
//   }
//   return (
//     <ResultEntryTable courseKey={courseKey} data={query.data} onNotify={onNotify} />
//   );
// }

// function ResultEntryTable({
//   courseKey,
//   data,
//   onNotify,
// }: {
//   courseKey: CourseKey;
//   data: CourseResultsResponse;
//   onNotify: (notice: NoticeState) => void;
// }) {
//   const saveMutation = useSaveCourseResults();
//   // Draft starts from the saved results, so reopening a submitted course shows
//   // the previously saved Pass/Fail values.
//   const [draft, setDraft] = useState<Record<string, ResultStatus | null>>(() =>
//     Object.fromEntries(data.entries.map((e) => [e.studentId, e.result])),
//   );

//   const readOnly = data.semesterStatus !== "active";
//   const total = data.entries.length;
//   const markedCount = data.entries.filter((e) => draft[e.studentId]).length;
//   const allMarked = total > 0 && markedCount === total;
//   const dirty = data.entries.some((e) => draft[e.studentId] !== e.result);
//   const isUpdate = data.submitted;
//   const canSubmit =
//     !readOnly &&
//     !saveMutation.isPending &&
//     allMarked &&
//     (isUpdate ? dirty : true);

//   const passCount = data.entries.filter((e) => draft[e.studentId] === "pass").length;
//   const failCount = data.entries.filter((e) => draft[e.studentId] === "fail").length;

//   const handleSave = () => {
//     if (!canSubmit) return; // guards against double-submit
//     saveMutation.mutate(
//       {
//         ...courseKey,
//         entries: data.entries.map((e) => ({
//           studentId: e.studentId,
//           result: draft[e.studentId] as ResultStatus,
//         })),
//       },
//       {
//         onSuccess: () =>
//           onNotify({
//             type: "success",
//             message: isUpdate
//               ? `Results updated for ${data.course.code}.`
//               : `Results saved for ${data.course.code}.`,
//           }),
//         onError: (error) =>
//           onNotify({
//             type: "error",
//             message: errorMessage(error, "Unable to save results. Please try again."),
//           }),
//       },
//     );
//   };

//   return (
//     <>
//       <div
//         className="card-head"
//         style={{ borderTop: "1px solid var(--line)" }}
//       >
//         <div>
//           <h2>
//             {data.course.code} · {data.course.name}
//           </h2>
//           <span className="meta">
//             {total} students · {passCount} pass · {failCount} fail
//             {!readOnly && markedCount < total
//               ? ` · ${total - markedCount} not marked`
//               : ""}
//           </span>
//         </div>
//         <SubmissionBadge done={data.submitted} />
//       </div>

//       {readOnly && (
//         <div className="card-body meta" role="note">
//           This semester has ended. Results are read-only.
//         </div>
//       )}

//       <div className="table-scroll">
//         <table>
//           <thead>
//             <tr>
//               <th>#</th>
//               <th>Student Name</th>
//               <th>Registration No.</th>
//               <th>Result</th>
//             </tr>
//           </thead>
//           <tbody>
//             {data.entries.map((entry, index) => (
//               <tr key={entry.studentId}>
//                 <td>{index + 1}</td>
//                 <td className="subj-title">{entry.studentName}</td>
//                 <td>{entry.registrationNo}</td>
//                 <td>
//                   <PassFailToggle
//                     name={entry.studentId}
//                     label={entry.studentName}
//                     value={draft[entry.studentId] ?? null}
//                     disabled={readOnly || saveMutation.isPending}
//                     onChange={(value) =>
//                       setDraft((prev) => ({ ...prev, [entry.studentId]: value }))
//                     }
//                   />
//                 </td>
//               </tr>
//             ))}
//             {total === 0 && (
//               <tr>
//                 <td
//                   colSpan={4}
//                   style={{
//                     textAlign: "center",
//                     color: "var(--ink-faint)",
//                     padding: 32,
//                   }}
//                 >
//                   No students are enrolled in this course.
//                 </td>
//               </tr>
//             )}
//           </tbody>
//         </table>
//       </div>

//       {!readOnly && total > 0 && (
//         <div className="card-head result-actions">
//           <span className="meta">
//             {allMarked
//               ? isUpdate && !dirty
//                 ? "No changes to update."
//                 : "Ready to submit."
//               : `Mark Pass or Fail for all students (${markedCount}/${total}).`}
//           </span>
//           <button
//             type="button"
//             className="btn"
//             onClick={handleSave}
//             disabled={!canSubmit}
//             aria-busy={saveMutation.isPending}
//           >
//             {saveMutation.isPending
//               ? isUpdate
//                 ? "Updating…"
//                 : "Saving…"
//               : isUpdate
//                 ? "Update Results"
//                 : "Save Results"}
//           </button>
//         </div>
//       )}
//     </>
//   );
// }

// function PassFailToggle({
//   name,
//   label,
//   value,
//   disabled,
//   onChange,
// }: {
//   name: string;
//   label: string;
//   value: ResultStatus | null;
//   disabled: boolean;
//   onChange: (value: ResultStatus) => void;
// }) {
//   return (
//     <div className="pf-toggle" role="radiogroup" aria-label={`Result for ${label}`}>
//       {(["pass", "fail"] as const).map((option) => (
//         <button
//           key={option}
//           type="button"
//           role="radio"
//           name={name}
//           aria-checked={value === option}
//           disabled={disabled}
//           className={`pf-toggle__btn${value === option ? ` is-${option}` : ""}`}
//           onClick={() => onChange(option)}
//         >
//           {option === "pass" ? "Pass" : "Fail"}
//         </button>
//       ))}
//     </div>
//   );
// }

// function ErrorBlock({
//   message,
//   onRetry,
// }: {
//   message: string;
//   onRetry: () => void;
// }) {
//   return (
//     <div className="card-body" role="alert">
//       <p style={{ color: "var(--red)" }}>{message}</p>
//       <button type="button" className="btn secondary" onClick={onRetry}>
//         Retry
//       </button>
//     </div>
//   );
// }

// // Re-exported so the history panel can reuse the same error block style.
// export { ErrorBlock };