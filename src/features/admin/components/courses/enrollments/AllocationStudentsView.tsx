import { useState } from "react";
import { BackButton } from "../../BackButton";
import { useAllocationStudents } from "../../../hooks/useCourseEnrollmentQueries";
import type { CourseEnrollmentType } from "../../../../../api/courseEnrollments";
import { TableSkeleton } from "../../../../../components/loading";
import EnrollmentDetailsModal from "./EnrollmentDetailsModal";
import SearchBar from "./SearchBar";
import { TypeBadge, getApiError } from "./enrollmentUi";

const PAGE_SIZE = 20;

type TypeFilter = CourseEnrollmentType | "all";

type Props = {
  allocationId: string;
  canModify: boolean;
  onBack: () => void;
  onAddStudent: () => void;
};

export default function AllocationStudentsView({
  allocationId,
  canModify,
  onBack,
  onAddStudent,
}: Props) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ id: string; status: string } | null>(null);

  const { data, isLoading, isError, error, isFetching } = useAllocationStudents(
    allocationId,
    {
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      enrollmentType: typeFilter === "all" ? undefined : typeFilter,
    },
  );

  if (isLoading)
    return (
      <div className="card-body">
        <TableSkeleton
          label="Loading students"
          headers={["Student", "Reg No", "Type", "Status", ""]}
          rows={6}
        />
      </div>
    );
  if (isError || !data) {
    return (
      <div className="card-body">
        <div className="notice error">
          {getApiError(error, "Unable to load enrolled students.")}
        </div>
        <BackButton label="Back to courses" onClick={onBack} />
      </div>
    );
  }

  const { allocation, counts, totalEnrolled, pagination } = data;

  // Counts are allocation-wide (not affected by search/filter) — per the API.
  const tabs: ReadonlyArray<readonly [TypeFilter, string, number]> = [
    ["all", "All", totalEnrolled],
    ["regular", "Regular", counts.regular],
    ["extra", "Extra", counts.extra],
    ["reappear", "Reappear", counts.reappear],
  ];

  return (
    <>
      {/* 3.1 Course details */}
      <div className="card-body" style={{ paddingBottom: 0 }}>
        <BackButton onClick={onBack} />
      </div>
      <div className="card-head">
        <div>
          <h2>{allocation.course.name}</h2>
          <div className="meta">
            {allocation.course.code} · {allocation.course.creditHours} credit hrs ·{" "}
            {allocation.faculty.name}
          </div>
          <div className="meta">
            {allocation.academicSession.name} · Semester{" "}
            {allocation.semester.number} · {allocation.section.batch.name} ·{" "}
            {allocation.section.name}
          </div>
        </div>
        <span className="status active">{totalEnrolled} Enrolled</span>
      </div>

      <div className="card-body">
        <div className="stats">
          <div className="stat"><div className="num">{counts.regular}</div><div className="lbl">Regular</div></div>
          <div className="stat"><div className="num">{counts.extra}</div><div className="lbl">Extra</div></div>
          <div className="stat"><div className="num">{counts.reappear}</div><div className="lbl">Reappear</div></div>
        </div>
      </div>

      {/* 3.2 Actions */}
      <div className="card-head" style={{ borderTop: "1px solid var(--line)" }}>
        <h2>Enrolled Students</h2>
        {canModify && (
          <button type="button" className="btn" onClick={onAddStudent}>
            + Add Student
          </button>
        )}
      </div>
      <div className="card-body" style={{ paddingBottom: 0 }}>
        <SearchBar
          ariaLabel="Search enrolled students"
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {/* 3.3 Filters + list */}
      <div className="tabs-row" role="tablist" aria-label="Enrollment type">
        {tabs.map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={typeFilter === key}
            className={`tab-btn${typeFilter === key ? " active" : ""}`}
            onClick={() => {
              setTypeFilter(key);
              setPage(1);
            }}
          >
            {label} ({count})
          </button>
        ))}
      </div>

      <div className="table-scroll" style={{ opacity: isFetching ? 0.6 : 1 }}>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Type</th>
              <th>Attempt</th>
              <th>Status</th>
              <th aria-hidden />
            </tr>
          </thead>
          <tbody>
            {data.data.map((row) => (
              <tr
                key={row.id}
                tabIndex={0}
                style={{ cursor: "pointer" }}
                onClick={() => setSelected({ id: row.id, status: row.status })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected({ id: row.id, status: row.status });
                  }
                }}
              >
                <td>
                  <div className="subj-title">{row.student.name}</div>
                  <div className="subj-sub">{row.student.registrationNumber}</div>
                </td>
                <td><TypeBadge type={row.enrollmentType} /></td>
                <td>Attempt {row.attemptNumber}</td>
                <td>
                  <span
                    className={`status ${row.status === "dropped" ? "inactive" : "enrolled"}`}
                  >
                    {row.status}
                  </span>
                </td>
                <td>›</td>
              </tr>
            ))}
            {data.data.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  style={{ textAlign: "center", color: "var(--ink-faint)", padding: 32 }}
                >
                  No students match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card-body pager-row">
        <span className="meta">
          {pagination.total} student{pagination.total === 1 ? "" : "s"}
        </span>
        <div className="inline-actions">
          <button
            type="button"
            className="btn secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span className="meta">
            {pagination.page} / {Math.max(pagination.totalPages, 1)}
          </span>
          <button
            type="button"
            className="btn secondary"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {/* 3.4 Row interaction */}
      {selected && (
        <EnrollmentDetailsModal
          enrollmentId={selected.id}
          status={selected.status}
          canModify={canModify}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}