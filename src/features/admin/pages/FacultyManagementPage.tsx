import { useState } from "react";
import {
  useFaculty,
  useUpdateFacultyStatus,
  useFacultyById,
} from "../hooks/useFacultyQueries";
import type { FacultyStatus } from "../api/faculty";
import AdminPasswordResetDialog from "../components/users/AdminPasswordResetDialog";
import { BackButton } from "../components/BackButton";
import { toLabel } from "../helpers/student.helpers";
import { ButtonLoader, ProfileSkeleton, TableSkeleton } from "../../../components/loading";

const ALL_STATUSES: (FacultyStatus | "all")[] = ["all", "active", "inactive"];

const statusClass: Record<FacultyStatus, string> = {
  active: "active",
  inactive: "inactive",
};

function FacultyManagementPage() {
  const [filterStatus, setFilterStatus] = useState<FacultyStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const status = filterStatus === "all" ? undefined : filterStatus;

  const {
    data: facultyData,
    isLoading,
    isError,
    error,
    refetch,
  } = useFaculty({
    page,
    limit: 20,
    search: search.trim() || undefined,
    status,
  });

  const updateStatusMutation = useUpdateFacultyStatus();

  const faculty = facultyData?.data ?? [];
  const meta = facultyData?.meta;

  const handleStatusChange = async (id: string, newStatus: FacultyStatus) => {
    await updateStatusMutation.mutateAsync({ id, status: newStatus });
  };

  if (selectedId) {
    return <FacultyDetail id={selectedId} onBack={() => setSelectedId(null)} />;
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Faculty Management</h1>
          <div className="today">
            Manage faculty profiles, account status, and teaching assignments.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="tabs-row">
          {ALL_STATUSES.map((statusOption) => (
            <button
              key={statusOption}
              type="button"
              className={`tab-btn${filterStatus === statusOption ? " active" : ""}`}
              onClick={() => {
                setFilterStatus(statusOption);
                setPage(1);
              }}
            >
              {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
            </button>
          ))}
        </div>

        <div className="card-head">
          <span className="meta">
            {isLoading
              ? "Loading…"
              : `${meta?.total ?? 0} member${(meta?.total ?? 0) !== 1 ? "s" : ""}`}
          </span>
          <div className="inline-actions">
            <input
              className="field-control"
              type="search"
              style={{ width: 260, maxWidth: "100%" }}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, or employee #…"
              aria-label="Search faculty"
            />
            {search && (
              <button
                type="button"
                className="btn secondary small"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {isError ? (
          <div className="card-body">
            <p className="notice error" style={{ margin: 0 }}>
              {(error as Error)?.message ?? "Failed to load faculty."}
            </p>
            <button
              type="button"
              className="btn secondary"
              style={{ marginTop: 12 }}
              onClick={() => refetch()}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {isLoading ? (
              <TableSkeleton
                label="Loading faculty members"
                headers={["Employee #", "Name", "Designation", "Email", "Phone", "Status", ""]}
                rows={6}
              />
            ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Employee #</th>
                    <th>Name</th>
                    <th className="col-hide-sm">Designation</th>
                    <th className="col-hide-sm">Email</th>
                    <th className="col-hide-sm">Phone</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {faculty.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          textAlign: "center",
                          color: "var(--ink-faint)",
                          fontStyle: "italic",
                        }}
                      >
                        {search.trim()
                          ? "No faculty members match your search."
                          : "No faculty members found."}
                      </td>
                    </tr>
                  )}
                  {faculty.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div className="subj-title">{member.employeeNumber}</div>
                        </td>
                        <td>
                          <div className="subj-title">
                            {member.firstName} {member.middleName} {member.lastName}
                          </div>
                          <div className="subj-sub col-show-sm">
                            {member.designation || "No designation"}
                          </div>
                        </td>
                        <td className="subj-sub col-hide-sm">
                          {member.designation || "—"}
                        </td>
                        <td className="subj-sub col-hide-sm">{member.email || "—"}</td>
                        <td className="subj-sub col-hide-sm">{member.phone || "—"}</td>
                        <td>
                          <span className={`status ${statusClass[member.status]}`}>
                            {toLabel(member.status)}
                          </span>
                        </td>
                        <td>
                          <div className="inline-actions" style={{ flexWrap: "nowrap" }}>
                            <button
                              type="button"
                              className="btn secondary small"
                              onClick={() => setSelectedId(member.id)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="btn secondary small"
                              disabled={updateStatusMutation.isPending}
                              onClick={() =>
                                handleStatusChange(
                                  member.id,
                                  member.status === "active" ? "inactive" : "active",
                                )
                              }
                            >
                              {updateStatusMutation.isPending ? (
                                <ButtonLoader label="Updating status" />
                              ) : member.status === "active" ? (
                                "Deactivate"
                              ) : (
                                "Activate"
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            )}

            {meta && meta.totalPages > 1 && (
              <div className="card-body" style={{ borderTop: "1px solid var(--line)" }}>
                <div className="pager-row">
                  <button
                    type="button"
                    className="btn secondary"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span className="meta">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn secondary"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function FacultyDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { data: faculty, isLoading } = useFacultyById(id);
  const [passwordResetOpen, setPasswordResetOpen] = useState(false);
  const [passwordResetDone, setPasswordResetDone] = useState(false);

  if (isLoading) {
    return <ProfileSkeleton label="Loading faculty member" fields={8} />;
  }

  if (!faculty) {
    return (
      <div className="card">
        <div className="card-body">
          <p className="empty-note">Faculty member not found.</p>
          <BackButton label="Back to faculty" onClick={onBack} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="topbar" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <BackButton onClick={onBack} />
          <div>
            <h1 style={{ marginBottom: 2 }}>
              {faculty.firstName} {faculty.middleName} {faculty.lastName}
            </h1>
            <div className="today">{faculty.designation || "Faculty member"}</div>
          </div>
        </div>
        <div className="inline-actions">
          <span className={`status ${statusClass[faculty.status]}`}>
            {toLabel(faculty.status)}
          </span>
          {faculty.user && (
            <button
              type="button"
              className="btn secondary"
              onClick={() => setPasswordResetOpen(true)}
            >
              Reset Password
            </button>
          )}
        </div>
      </div>

      {passwordResetDone && (
        <div className="notice success" role="status" style={{ marginBottom: 16 }}>
          Password reset. The faculty member must change it at next sign-in.
        </div>
      )}

      <div className="profile-grid">
        <div className="card">
          <div className="card-head">
            <h2>Personal Information</h2>
          </div>
          <div className="profile-fields">
            {[
              { label: "Employee Number", value: faculty.employeeNumber },
              { label: "Email", value: faculty.email || "—" },
              { label: "Phone", value: faculty.phone || "—" },
              { label: "CNIC", value: faculty.cnic || "—" },
              { label: "Date of Birth", value: faculty.dateOfBirth || "—" },
              { label: "Gender", value: faculty.gender || "—" },
              { label: "Address", value: faculty.address || "—" },
              { label: "City", value: faculty.city || "—" },
            ].map((field) => (
              <div className="profile-field" key={field.label}>
                <div className="profile-field__label">{field.label}</div>
                <div className="profile-field__value">{field.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="card">
            <div className="card-head">
              <h2>Professional Information</h2>
            </div>
            <div className="profile-fields">
              {[
                { label: "Designation", value: faculty.designation || "—" },
                { label: "Qualification", value: faculty.qualification || "—" },
                { label: "Joining Date", value: faculty.joiningDate || "—" },
              ].map((field) => (
                <div className="profile-field" key={field.label}>
                  <div className="profile-field__label">{field.label}</div>
                  <div className="profile-field__value">{field.value}</div>
                </div>
              ))}
            </div>
          </div>

          {faculty.user && (
            <div className="card">
              <div className="card-head">
                <h2>User Account</h2>
              </div>
              <div className="profile-fields">
                <div className="profile-field">
                  <div className="profile-field__label">Username</div>
                  <div className="profile-field__value">{faculty.user.username}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {faculty.user && (
        <AdminPasswordResetDialog
          open={passwordResetOpen}
          userId={faculty.user.id}
          username={faculty.user.username}
          onClose={() => setPasswordResetOpen(false)}
          onSuccess={() => setPasswordResetDone(true)}
        />
      )}
    </>
  );
}

export default FacultyManagementPage;
