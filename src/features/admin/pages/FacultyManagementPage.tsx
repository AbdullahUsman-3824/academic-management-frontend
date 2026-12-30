import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  useFaculty,
  useCreateFaculty,
  useUpdateFacultyStatus,
  useFacultyById,
} from "../hooks/useFacultyQueries";
import { previewFacultyUsername } from "../api/faculty";
import type { CreateFacultyPayload, FacultyStatus } from "../api/faculty";
import NewCredentials from "../components/users/NewCredentials";
import type { NewCredential } from "../components/users/NewCredentials";
import AdminPasswordResetDialog from "../components/users/AdminPasswordResetDialog";
import { BackButton } from "../components/BackButton";
import { PageHeader } from "../components/PageHeader";
import { extractErrorMessage, toLabel } from "../helpers/student.helpers";
import { ButtonLoader, ProfileSkeleton, TableSkeleton } from "../../../components/loading";

const statusClass: Record<FacultyStatus, string> = {
  active: "active",
  inactive: "inactive",
};

function FacultyManagementPage() {
  const [filterStatus, setFilterStatus] = useState<FacultyStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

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
        <button type="button" className="btn" onClick={() => setCreateOpen(true)}>
          Add faculty
        </button>
      </div>

      {createOpen && <CreateFacultyDialog onClose={() => setCreateOpen(false)} />}

      <div className="card">
        <div className="card-body">
          <div className="toolbar-grid filters-row">
            <label className="field-label">
              Search
              <input
                className="field-control"
                type="search"
                placeholder="Name, username, email, or CNIC…"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                aria-label="Search faculty"
              />
            </label>

            <label className="field-label">
              Status
              <select
                className="field-control"
                value={filterStatus}
                onChange={(event) => {
                  setFilterStatus(event.target.value as FacultyStatus | "all");
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            <div
              className="inline-actions"
              style={{ height: 38, alignItems: "center", justifyContent: "flex-end" }}
            >
              <span className="meta">
                {isLoading
                  ? "Loading…"
                  : `${meta?.total ?? 0} member${(meta?.total ?? 0) !== 1 ? "s" : ""}`}
              </span>
            </div>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--line)" }} />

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
                headers={["Username", "Name", "Designation", "Email", "Phone", "Status", ""]}
                rows={6}
              />
            ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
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
                          <div className="subj-title">{member.username}</div>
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

function CreateFacultyDialog({ onClose }: { onClose: () => void }) {
  const createFaculty = useCreateFaculty();
  const [values, setValues] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "",
    qualification: "",
    cnic: "",
    dateOfBirth: "",
    gender: "",
    address: "",
    city: "",
    joiningDate: "",
    username: "",
  });
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [created, setCreated] = useState<NewCredential | null>(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (usernameEdited) return;
    if (!values.firstName.trim()) {
      setValues((current) => current.username ? { ...current, username: "" } : current);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      previewFacultyUsername({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim() || undefined,
      }).then((username) => {
        if (active) setValues((current) => ({ ...current, username }));
      }).catch(() => {
        if (active) setValues((current) => current.username ? { ...current, username: "" } : current);
      });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [values.firstName, values.lastName, usernameEdited]);

  const update = (field: keyof typeof values, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    const payload: CreateFacultyPayload = {
      firstName: values.firstName.trim(),
      middleName: values.middleName.trim() || undefined,
      lastName: values.lastName.trim() || undefined,
      email: values.email.trim() || undefined,
      phone: values.phone.trim() || undefined,
      designation: values.designation.trim() || undefined,
      qualification: values.qualification.trim() || undefined,
      cnic: values.cnic.trim() || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
      gender: values.gender || undefined,
      address: values.address.trim() || undefined,
      city: values.city.trim() || undefined,
      joiningDate: values.joiningDate || undefined,
      username: values.username.trim() || undefined,
    };
    try {
      const faculty = await createFaculty.mutateAsync(payload);
      setCreated({
        username: faculty.user?.username ?? values.username.trim(),
        temporaryPassword: faculty.temporaryPassword,
      });
    } catch (error) {
      setFormError(extractErrorMessage(error, "Could not create faculty account."));
    }
  };

  const input = (field: keyof typeof values, label: string, required = false) => (
    <label className="field-label">
      {label}{required ? " *" : ""}
      <input
        className="field-control"
        type={field === "email" ? "email" : field === "dateOfBirth" || field === "joiningDate" ? "date" : "text"}
        value={values[field]}
        required={required}
        onChange={(event) => update(field, event.target.value)}
      />
    </label>
  );

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !createFaculty.isPending && !created && onClose()} style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", padding: 16, background: "rgba(0, 0, 0, .45)" }}>
      <form className="card" onSubmit={submit} style={{ width: "min(680px, calc(100vw - 32px))", maxHeight: "90vh", overflow: "auto", padding: 24 }}>
        <div className="card-head"><h2>Add faculty member</h2></div>
        <div className="toolbar-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
          {input("firstName", "First name", true)}
          {input("lastName", "Last name")}
          {input("middleName", "Middle name")}
          {input("email", "Email")}
          {input("phone", "Phone")}
          {input("cnic", "CNIC")}
          {input("designation", "Designation")}
          {input("qualification", "Qualification")}
          {input("dateOfBirth", "Date of birth")}
          {input("joiningDate", "Joining date")}
          {input("address", "Address")}
          {input("city", "City")}
          <label className="field-label">
            Gender
            <select className="field-control" value={values.gender} onChange={(event) => update("gender", event.target.value)}>
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="field-label">
            Username (auto-generated)
            <input
              className="field-control"
              value={values.username}
              onChange={(event) => {
                setUsernameEdited(Boolean(event.target.value));
                update("username", event.target.value);
              }}
            />
            <span className="meta">Generated from the faculty name. You can edit it before creating the account.</span>
          </label>
        </div>
        {created && (
          <div style={{ marginTop: 14 }}>
            <NewCredentials {...created} />
          </div>
        )}
        {formError && <p className="notice error" role="alert">{formError}</p>}
        <div className="inline-actions" style={{ justifyContent: "flex-end", marginTop: 18 }}>
          {created ? (
            <button type="button" className="btn" onClick={onClose}>Done</button>
          ) : (
            <>
              <button type="button" className="btn secondary" disabled={createFaculty.isPending} onClick={onClose}>Cancel</button>
              <button type="submit" className="btn" disabled={createFaculty.isPending || !values.firstName.trim()}>
                {createFaculty.isPending ? <ButtonLoader label="Creating faculty" /> : "Create faculty"}
              </button>
            </>
          )}
        </div>
      </form>
    </div>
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
      <PageHeader
        onBack={onBack}
        title={[faculty.firstName, faculty.middleName, faculty.lastName]
          .filter(Boolean)
          .join(" ")}
        badge={
          <span className={`status ${statusClass[faculty.status]}`}>
            {toLabel(faculty.status)}
          </span>
        }
        subtitle={faculty.designation || "Faculty member"}
        actions={
          faculty.user ? (
            <button
              type="button"
              className="btn secondary"
              onClick={() => setPasswordResetOpen(true)}
            >
              Reset Password
            </button>
          ) : undefined
        }
      />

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
