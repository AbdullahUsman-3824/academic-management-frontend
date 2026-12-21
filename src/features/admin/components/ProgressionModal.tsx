import { useMemo, useState } from "react";
import {
  useProgressionPreview,
  useImplementProgression,
} from "../hooks/useAcademicQueries";
import type {
  ImplementProgressionResponse,
  ProgressionOutcome,
} from "../types/academics.types";

interface Props {
  academicSessionId: string;
  onClose: () => void;
}

const groupKey = (batchId: string, from: number, to: number) =>
  `${batchId}:${from}:${to}`;

const OUTCOME_STYLE: Record<
  ProgressionOutcome,
  { label: string; background: string; color: string }
> = {
  PROMOTE: { label: "Promote", background: "#E8F5E9", color: "#2E7D32" },
  REPEAT: { label: "Repeat", background: "#FBF3DF", color: "#8A6A1F" },
  GRADUATE: { label: "Pass out", background: "#E3F2FD", color: "#1565C0" },
  INELIGIBLE: { label: "Ineligible", background: "#FBE9E7", color: "#A63A28" },
};

function OutcomeBadge({ outcome }: { outcome: ProgressionOutcome }) {
  const style = OUTCOME_STYLE[outcome];
  return (
    <span
      style={{
        fontSize: 11,
        background: style.background,
        color: style.color,
        padding: "2px 6px",
        borderRadius: 4,
        whiteSpace: "nowrap",
      }}
    >
      {style.label}
    </span>
  );
}

export function ProgressionModal({ academicSessionId, onClose }: Props) {
  const { data, isLoading, isError, error } =
    useProgressionPreview(academicSessionId);
  const implement = useImplementProgression();

  // Exclusion state (sent to the implement API on confirm)
  const [excludedGroups, setExcludedGroups] = useState<Set<string>>(new Set());
  const [excludedStudents, setExcludedStudents] = useState<Set<string>>(
    new Set(),
  );

  // UI state
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  // studentId -> overridden targetSemester (only entries that differ from default)
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  // studentId -> target section override
  const [sectionOverrides, setSectionOverrides] = useState<
    Record<string, string>
  >({});
  // batchId -> default target section for the batch
  const [batchSectionDefaults, setBatchSectionDefaults] = useState<
    Record<string, string>
  >({});
  const [done, setDone] = useState<ImplementProgressionResponse | null>(null);

  const batches = useMemo(() => data?.batches ?? [], [data?.batches]);

  // ── Summary numbers ───────────────────────────────────────────────────────
  const summary = useMemo(() => {
    let promote = 0;
    let repeat = 0;
    let graduate = 0;
    let ineligible = 0;
    let excluded = 0;
    let blocked = false;
    let missingSections = false;

    for (const b of batches) {
      for (const t of b.transitions) {
        const key = groupKey(b.batchId, t.fromSemester, t.toSemester);
        const groupExcluded = excludedGroups.has(key);

        for (const s of t.students) {
          if (groupExcluded || excludedStudents.has(s.studentId)) {
            excluded++;
            continue;
          }
          if (s.outcome === "INELIGIBLE") {
            ineligible++;
            continue;
          }
          if (b.sections.length === 0) missingSections = true;
          if (s.outcome === "GRADUATE") graduate++;
          else if (s.outcome === "REPEAT") repeat++;
          else {
            promote++;
            if (t.missingTargetSemester) blocked = true;
          }
        }
      }
    }

    return {
      promote,
      repeat,
      graduate,
      ineligible,
      excluded,
      processed: promote + repeat + graduate,
      blocked,
      missingSections,
    };
  }, [batches, excludedGroups, excludedStudents]);

  const effectiveSection = (
    batch: (typeof batches)[number],
    studentId: string,
    defaultTargetSectionId: string | null,
  ) =>
    sectionOverrides[studentId] ??
    batchSectionDefaults[batch.batchId] ??
    defaultTargetSectionId ??
    batch.sections[0]?.id ??
    "";

  // ── Toggles ───────────────────────────────────────────────────────────────
  const toggleGroup = (
    batchId: string,
    t: (typeof batches)[number]["transitions"][number],
  ) => {
    const key = groupKey(batchId, t.fromSemester, t.toSemester);

    setExcludedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

    // Group level change resets individual exclusions of this group
    setExcludedStudents((prev) => {
      const next = new Set(prev);
      for (const s of t.students) next.delete(s.studentId);
      return next;
    });
  };

  const toggleBatch = (b: (typeof batches)[number]) => {
    const keys = b.transitions.map((t) =>
      groupKey(b.batchId, t.fromSemester, t.toSemester),
    );
    const allExcluded = keys.every((k) => excludedGroups.has(k));

    setExcludedGroups((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (allExcluded) next.delete(k);
        else next.add(k);
      }
      return next;
    });

    setExcludedStudents((prev) => {
      const next = new Set(prev);
      for (const t of b.transitions) {
        for (const s of t.students) next.delete(s.studentId);
      }
      return next;
    });
  };

  const toggleStudent = (studentId: string) => {
    setExcludedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const toggleExpanded = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleOverride = (
    studentId: string,
    value: number,
    defaultValue: number,
  ) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (value === defaultValue) delete next[studentId];
      else next[studentId] = value;
      return next;
    });
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleImplement = () => {
    const excludedGroupsPayload: {
      batchId: string;
      fromSemester: number;
      toSemester: number;
    }[] = [];
    const excludedStudentIds: string[] = [];
    const sectionAssignments: {
      studentId: string;
      targetSectionId: string;
    }[] = [];
    const fullyExcludedIds = new Set<string>();

    for (const b of batches) {
      for (const t of b.transitions) {
        const key = groupKey(b.batchId, t.fromSemester, t.toSemester);
        const groupExcluded = excludedGroups.has(key);
        if (groupExcluded) {
          excludedGroupsPayload.push({
            batchId: b.batchId,
            fromSemester: t.fromSemester,
            toSemester: t.toSemester,
          });
        }

        for (const s of t.students) {
          if (groupExcluded || excludedStudents.has(s.studentId)) {
            if (!groupExcluded) excludedStudentIds.push(s.studentId);
            fullyExcludedIds.add(s.studentId);
            continue;
          }
          if (s.outcome === "INELIGIBLE") continue;

          const sectionId = effectiveSection(b, s.studentId, s.targetSectionId);
          if (sectionId && sectionId !== s.targetSectionId) {
            sectionAssignments.push({
              studentId: s.studentId,
              targetSectionId: sectionId,
            });
          }
        }
      }
    }

    // Only send adjustments for students who will actually progress
    const adjustments = Object.entries(overrides)
      .filter(([studentId]) => !fullyExcludedIds.has(studentId))
      .map(([studentId, targetSemester]) => ({ studentId, targetSemester }));

    implement.mutate(
      {
        academicSessionId,
        adjustments: adjustments.length ? adjustments : undefined,
        excludedGroups: excludedGroupsPayload.length
          ? excludedGroupsPayload
          : undefined,
        excludedStudentIds: excludedStudentIds.length
          ? excludedStudentIds
          : undefined,
        sectionAssignments: sectionAssignments.length
          ? sectionAssignments
          : undefined,
      },
      {
        onSuccess: (res) => {
          setConfirmOpen(false);
          setDone(res);
        },
      },
    );
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 20,
      }}
    >
      <div
        className="card"
        style={{
          width: "min(1000px, 100%)",
          maxHeight: "87vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div className="card-head">
          <h2>Run Progression</h2>
          <button
            type="button"
            className="btn secondary"
            onClick={onClose}
            disabled={implement.isPending}
          >
            Close
          </button>
        </div>

        <div className="card-body" style={{ overflowY: "auto" }}>
          {isLoading && (
            <p style={{ color: "var(--ink-faint)" }}>Loading preview…</p>
          )}
          {isError && (
            <p style={{ color: "crimson" }}>
              {(error as Error)?.message ??
                "Failed to load progression preview."}
            </p>
          )}

          {done && (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>✓</div>
              <h3 style={{ margin: "0 0 6px" }}>Progression complete</h3>
              <p style={{ color: "var(--ink-faint)", marginBottom: 16 }}>
                {done.createdCount} student record
                {done.createdCount === 1 ? "" : "s"} created for{" "}
                {data?.academicSessionName}
                {done.skippedCount > 0 && `, ${done.skippedCount} skipped`}.
              </p>

              <div
                style={{
                  textAlign: "left",
                  maxWidth: 640,
                  margin: "0 auto 16px",
                  border: "1px solid var(--line)",
                  borderRadius: 6,
                  padding: "12px 16px",
                  fontSize: 13,
                  lineHeight: 1.7,
                }}
              >
                <div>
                  Passed out: <strong>{done.graduatedCount}</strong>
                </div>
                <div>
                  Repeated semester: <strong>{done.repeatedCount}</strong>
                </div>
                <div>
                  Course enrollments created:{" "}
                  <strong>{done.enrollmentsCreated}</strong>
                  {done.retakeEnrollmentsCreated > 0 &&
                    ` (${done.retakeEnrollmentsCreated} reappear)`}
                </div>
                {done.batchCompleted.length > 0 && (
                  <div>
                    Batches completed:{" "}
                    <strong>
                      {done.batchCompleted.map((b) => b.name).join(", ")}
                    </strong>
                  </div>
                )}
                {done.ineligible.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ color: "#A63A28", fontWeight: 600 }}>
                      Ineligible (not progressed): {done.ineligible.length}
                    </div>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                      {done.ineligible.map((s) => (
                        <li key={s.studentId}>
                          {s.regNumber} — {s.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {done.warnings.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ color: "#8A6A1F", fontWeight: 600 }}>
                      Warnings
                    </div>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                      {done.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn"
                style={{ marginTop: 8 }}
                onClick={onClose}
              >
                Done
              </button>
            </div>
          )}

          {!done && data && (
            <>
              <p
                style={{
                  color: "var(--ink-faint)",
                  marginBottom: 16,
                  fontSize: 13,
                }}
              >
                Progressing eligible students into{" "}
                <strong>{data.academicSessionName}</strong>. Final-semester
                students who completed all requirements are passed out; students
                with unfinalized results are left untouched. Promoted and
                repeating students are auto-enrolled in the active allocations
                of their target section. Untick a group to skip it, expand it to
                skip students, change target semester or assign a section.
              </p>

              {/* Summary */}
              <div
                style={{
                  display: "flex",
                  gap: 16,
                  flexWrap: "wrap",
                  padding: "10px 12px",
                  border: "1px solid var(--line)",
                  borderRadius: 6,
                  marginBottom: 16,
                  fontSize: 13,
                }}
              >
                <span>
                  Total: <strong>{data.totalStudents}</strong>
                </span>
                <span>
                  Will progress: <strong>{summary.processed}</strong>
                </span>
                <span>
                  Pass out: <strong>{summary.graduate}</strong>
                </span>
                <span>
                  Repeat: <strong>{summary.repeat}</strong>
                </span>
                <span>
                  Ineligible: <strong>{summary.ineligible}</strong>
                </span>
                <span>
                  Excluded: <strong>{summary.excluded}</strong>
                </span>
              </div>

              {summary.blocked && (
                <div
                  style={{
                    background: "#FBE9E7",
                    border: "1px solid #F3C2BA",
                    borderRadius: 6,
                    padding: "8px 12px",
                    fontSize: 12,
                    color: "#A63A28",
                    marginBottom: 16,
                  }}
                >
                  Some included groups have a target semester that does not
                  exist in the database. Exclude them or add the semester first.
                </div>
              )}

              {summary.missingSections && (
                <div
                  style={{
                    background: "#FBE9E7",
                    border: "1px solid #F3C2BA",
                    borderRadius: 6,
                    padding: "8px 12px",
                    fontSize: 12,
                    color: "#A63A28",
                    marginBottom: 16,
                  }}
                >
                  A batch has no active sections left. Create a section for it
                  before running progression.
                </div>
              )}

              {data.totalStudents === 0 && (
                <p style={{ color: "var(--ink-faint)" }}>
                  No eligible students found for this session.
                </p>
              )}

              {batches.map((b) => {
                const keys = b.transitions.map((t) =>
                  groupKey(b.batchId, t.fromSemester, t.toSemester),
                );
                const allExcluded = keys.every((k) => excludedGroups.has(k));

                return (
                  <div
                    key={b.batchId}
                    style={{
                      marginBottom: 20,
                      border: "1px solid var(--line)",
                      borderRadius: 6,
                    }}
                  >
                    {/* Batch header */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "10px 12px",
                        borderBottom: "1px solid var(--line)",
                        flexWrap: "wrap",
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={!allExcluded}
                          onChange={() => toggleBatch(b)}
                        />
                        <strong style={{ fontSize: 14 }}>{b.batchName}</strong>
                      </label>
                      <span style={{ color: "var(--ink-faint)", fontSize: 12 }}>
                        {b.totalStudents} students
                      </span>
                      {b.sections.length > 0 && (
                        <label
                          style={{
                            marginLeft: "auto",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                            color: "var(--ink-faint)",
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          Section for this batch
                          <select
                            value={batchSectionDefaults[b.batchId] ?? ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              setBatchSectionDefaults((prev) => {
                                const next = { ...prev };
                                if (value) next[b.batchId] = value;
                                else delete next[b.batchId];
                                return next;
                              });
                              setSectionOverrides((prev) => {
                                const students = new Set(
                                  b.transitions.flatMap((t) =>
                                    t.students.map((s) => s.studentId),
                                  ),
                                );
                                const next = { ...prev };
                                for (const id of students) delete next[id];
                                return next;
                              });
                            }}
                            style={{
                              padding: "3px 6px",
                              border: "1px solid var(--line)",
                              borderRadius: 4,
                              fontSize: 12.5,
                            }}
                          >
                            <option value="">Keep each student&apos;s</option>
                            {b.sections.map((section) => (
                              <option key={section.id} value={section.id}>
                                {section.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    {/* Transitions */}
                    {b.transitions.map((t) => {
                      const key = groupKey(
                        b.batchId,
                        t.fromSemester,
                        t.toSemester,
                      );
                      const groupExcluded = excludedGroups.has(key);
                      const isOpen = expanded.has(key);
                      const excludedInGroup = t.students.filter((s) =>
                        excludedStudents.has(s.studentId),
                      ).length;

                      return (
                        <div
                          key={key}
                          style={{ borderBottom: "1px solid var(--line)" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              padding: "8px 12px",
                              opacity: groupExcluded ? 0.55 : 1,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={!groupExcluded}
                              onChange={() => toggleGroup(b.batchId, t)}
                            />
                            <span style={{ fontSize: 13 }}>
                              Sem {t.fromSemester} → Sem {t.toSemester}
                            </span>
                            <span
                              style={{
                                color: "var(--ink-faint)",
                                fontSize: 12,
                              }}
                            >
                              {t.count} student{t.count !== 1 ? "s" : ""}
                              {excludedInGroup > 0 &&
                                !groupExcluded &&
                                `, ${excludedInGroup} excluded`}
                            </span>
                            {t.isFinal && (
                              <span
                                style={{
                                  fontSize: 11,
                                  background: "#FBF3DF",
                                  color: "#8A6A1F",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                Final semester
                              </span>
                            )}
                            {t.missingTargetSemester && (
                              <span
                                style={{
                                  fontSize: 11,
                                  background: "#FBE9E7",
                                  color: "#A63A28",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                Target semester missing
                              </span>
                            )}
                            <button
                              type="button"
                              className="btn secondary"
                              style={{
                                marginLeft: "auto",
                                padding: "3px 10px",
                                fontSize: 12,
                              }}
                              onClick={() => toggleExpanded(key)}
                            >
                              {isOpen ? "Hide students" : "View students"}
                            </button>
                          </div>

                          {isOpen && (
                            <div className="table-scroll">
                              <table>
                                <thead>
                                  <tr>
                                    <th></th>
                                    <th>Reg. No</th>
                                    <th>Name</th>
                                    <th>Outcome</th>
                                    <th>Target Sem</th>
                                    <th>Section</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {t.students.map((s) => {
                                    const studentExcluded =
                                      groupExcluded ||
                                      excludedStudents.has(s.studentId);
                                    const editable =
                                      !studentExcluded &&
                                      s.outcome !== "INELIGIBLE" &&
                                      s.outcome !== "GRADUATE";
                                    return (
                                      <tr
                                        key={s.studentId}
                                        style={{
                                          opacity: studentExcluded ? 0.5 : 1,
                                        }}
                                      >
                                        <td>
                                          <input
                                            type="checkbox"
                                            checked={!studentExcluded}
                                            disabled={
                                              groupExcluded ||
                                              s.outcome === "INELIGIBLE"
                                            }
                                            onChange={() =>
                                              toggleStudent(s.studentId)
                                            }
                                          />
                                        </td>
                                        <td className="subj-title">
                                          {s.regNumber}
                                        </td>
                                        <td>
                                          <div>{s.fullName}</div>
                                          {s.outcome === "INELIGIBLE" &&
                                            s.reason && (
                                              <div
                                                style={{
                                                  fontSize: 11,
                                                  color: "#A63A28",
                                                }}
                                              >
                                                {s.reason}
                                              </div>
                                            )}
                                          {s.outcome !== "INELIGIBLE" &&
                                            s.failedCourses.length > 0 && (
                                              <div
                                                style={{
                                                  fontSize: 11,
                                                  color: "var(--ink-faint)",
                                                }}
                                              >
                                                Reappear:{" "}
                                                {s.failedCourses
                                                  .map((c) => c.code)
                                                  .join(", ")}
                                              </div>
                                            )}
                                        </td>
                                        <td>
                                          <OutcomeBadge outcome={s.outcome} />
                                        </td>
                                        <td>
                                          <input
                                            type="number"
                                            min={1}
                                            max={12}
                                            disabled={!editable}
                                            value={
                                              overrides[s.studentId] ??
                                              t.toSemester
                                            }
                                            onChange={(e) =>
                                              handleOverride(
                                                s.studentId,
                                                Number(e.target.value),
                                                t.toSemester,
                                              )
                                            }
                                            style={{
                                              width: 60,
                                              padding: "3px 6px",
                                              border: "1px solid var(--line)",
                                              borderRadius: 4,
                                              fontSize: 12.5,
                                            }}
                                          />
                                        </td>
                                        <td className="subj-sub">
                                          {editable && b.sections.length > 0 ? (
                                            <select
                                              value={effectiveSection(
                                                b,
                                                s.studentId,
                                                s.targetSectionId,
                                              )}
                                              onChange={(e) =>
                                                setSectionOverrides(
                                                  (prev) => ({
                                                    ...prev,
                                                    [s.studentId]: e.target.value,
                                                  }),
                                                )
                                              }
                                              style={{
                                                padding: "3px 6px",
                                                border: "1px solid var(--line)",
                                                borderRadius: 4,
                                                fontSize: 12.5,
                                              }}
                                            >
                                              {b.sections.map((section) => (
                                                <option
                                                  key={section.id}
                                                  value={section.id}
                                                >
                                                  {section.name}
                                                </option>
                                              ))}
                                            </select>
                                          ) : (
                                            s.currentSectionName ?? "-"
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {implement.isError && (
                <p style={{ color: "crimson", marginBottom: 12 }}>
                  {(implement.error as Error)?.message ??
                    "Failed to implement progression."}
                </p>
              )}

              <button
                type="button"
                className="btn"
                disabled={
                  implement.isPending ||
                  summary.processed === 0 ||
                  summary.blocked ||
                  summary.missingSections
                }
                onClick={() => setConfirmOpen(true)}
              >
                {implement.isPending
                  ? "Implementing…"
                  : `Implement for ${summary.processed} students`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Confirm dialog ─────────────────────────────────────────────── */}
      {confirmOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: 20,
          }}
          onClick={
            implement.isPending ? undefined : () => setConfirmOpen(false)
          }
        >
          <div
            className="card"
            style={{ width: "min(460px, 100%)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-head">
              <h2>Confirm Progression</h2>
            </div>

            <div className="card-body">
              <p
                style={{
                  margin: "0 0 18px",
                  fontSize: 13,
                  lineHeight: 1.5,
                  color: "var(--ink-soft)",
                }}
              >
                This will create{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {summary.promote + summary.repeat}
                </strong>{" "}
                academic record
                {summary.promote + summary.repeat === 1 ? "" : "s"}, pass out{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {summary.graduate}
                </strong>{" "}
                student{summary.graduate === 1 ? "" : "s"}, auto-enroll everyone
                in existing course allocations and mark this session as
                progressed.
                {summary.excluded > 0 && (
                  <>
                    {" "}
                    <strong>{summary.excluded}</strong> excluded.
                  </>
                )}{" "}
                Continue?
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setConfirmOpen(false)}
                  disabled={implement.isPending}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={handleImplement}
                  disabled={implement.isPending}
                >
                  {implement.isPending ? "Implementing…" : "Implement"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
