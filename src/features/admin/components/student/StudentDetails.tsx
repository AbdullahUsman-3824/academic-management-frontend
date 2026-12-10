import type { ReactNode } from "react";
import type { AdminStudentDetail } from "../../types/student.types";
import {
  capitalize,
  formatDate,
  formatDateTime,
  toLabel,
} from "../../helpers/student.helpers";

interface StudentDetailsProps {
  student: AdminStudentDetail;
}

type Row = [label: string, value: ReactNode];

function Section({
  title,
  rows,
  leading,
}: {
  title: string;
  rows: Row[];
  leading?: ReactNode;
}) {
  return (
    <div className="card">
      <div className="card-head">
        <h2>{title}</h2>
      </div>
      {leading}
      <div className="profile-fields">
        {rows.map(([label, value]) => (
          <div className="profile-field" key={label}>
            <div className="profile-field__label">{label}</div>
            <div className="profile-field__value">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export function StudentDetails({ student }: StudentDetailsProps) {
  const s = student;
  return (
    <div className="profile-grid">
      <Section
        title="Personal Information"
        leading={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "16px 18px",
              borderBottom: "1px solid var(--line)",
            }}
          >
            {s.profileImageUrl ? (
              <img
                src={s.profileImageUrl}
                alt={`${s.fullName} profile`}
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "1px solid var(--line)",
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: "var(--green-900)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {getInitials(s.fullName)}
              </div>
            )}
            <div>
              <div className="profile-field__label">Profile Photo</div>
              <div className="meta">
                {s.profileImageUrl ? "Current photo" : "No photo uploaded"}
              </div>
            </div>
          </div>
        }
        rows={[
          ["Email", s.email ?? "—"],
          ["Phone", s.phone ?? "—"],
          ["Date of Birth", formatDate(s.dateOfBirth)],
          ["Gender", capitalize(s.gender)],
          ["CNIC", s.cnic ?? "—"],
        ]}
      />

      <Section
        title="Enrollment Information"
        rows={[
          ["Registration Number", s.stdRegNumber],
          ["Batch", s.batchName ?? "—"],
          ["Current Semester", s.currentSemester?.toString() ?? "—"],
          ["Current Section", s.currentSection ?? "—"],
          ["Academic Session", s.currentAcademicSession ?? "—"],
          ["Admission Date", formatDate(s.admissionDate)],
        ]}
      />

      <Section
        title="Account Information"
        rows={[
          ["Username", s.username],
          ["Account Status", capitalize(s.accountStatus)],
          ["Last Login", formatDateTime(s.lastLoginAt)],
          ["Created At", formatDateTime(s.createdAt)],
          ["Updated At", formatDateTime(s.updatedAt)],
        ]}
      />

      <Section
        title="Guardian Information"
        rows={[
          ["Guardian Name", s.guardianName ?? "—"],
          ["Relation", s.guardianRelation ?? "—"],
          ["Guardian Phone", s.guardianPhone ?? "—"],
          ["Guardian CNIC", s.guardianCnic ?? "—"],
          ["Address", s.address ?? "—"],
          ["City", s.city ?? "—"],
        ]}
      />
    </div>
  );
}
