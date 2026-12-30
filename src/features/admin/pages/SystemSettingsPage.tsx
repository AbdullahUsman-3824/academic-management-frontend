import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import SaveRounded from "@mui/icons-material/SaveRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import apiClient from "../../../api/client";
import { openPreviewDocument } from "../../finance/components/printDocument";
import { ButtonLoader, CardSkeleton, Skeleton } from "../../../components/loading";

type Setting = {
  key: string;
  category: string;
  description: string;
  value: unknown;
  sensitive: boolean;
  configured: boolean;
};
type GroupedSettings = Record<string, Setting[]>;

type SectionDef = {
  title: string;
  hint?: string;
  keys: string[];
  action?: "voucher-preview";
};
type TabDef = { key: string; label: string; sections: SectionDef[] };

const TABS: TabDef[] = [
  {
    key: "institution",
    label: "Institution",
    sections: [
      {
        title: "Identity",
        hint: "Shown in the portal header, page titles, and printed documents.",
        keys: ["institution.name", "institution.affiliations", "institution.logo"],
      },
      {
        title: "Contact details",
        hint: "Used on official correspondence and receipts.",
        keys: [
          "institution.address",
          "institution.contactEmail",
          "institution.contactPhone",
          "institution.websiteUrl",
        ],
      },
      {
        title: "Regional formats",
        hint: "Applies to dates and amounts across the portals.",
        keys: ["institution.timezone", "institution.dateFormat", "institution.currency"],
      },
    ],
  },
  {
    key: "academic",
    label: "Academic",
    sections: [
      {
        title: "Program defaults",
        hint: "Applied when batches and sections are created.",
        keys: ["academic.defaultProgramDuration", "academic.defaultSectionCapacity"],
      },
      {
        title: "Allocations & enrollment",
        hint: "Rules enforced by course allocation and enrollment workflows.",
        keys: [
          "allocation.maxPerFacultyPerSession",
          "enrollment.allowExtraCourseEnrollment",
          "enrollment.allowReappearEnrollment",
        ],
      },
    ],
  },
  {
    key: "finance",
    label: "Finance",
    sections: [
      {
        title: "Bank account on challans",
        hint: "Printed on every new challan. The finance desk cannot change it per challan.",
        keys: [
          "finance.bankName",
          "finance.bankBranch",
          "finance.bankAccount",
          "finance.paymentChannel",
        ],
        action: "voucher-preview",
      },
      {
        title: "Closed period",
        hint: "Protects months that were already reported.",
        keys: ["finance.booksClosedThrough"],
      },
    ],
  },
  {
    key: "accounts",
    label: "Accounts & Security",
    sections: [
      {
        title: "Student accounts",
        hint: "Students sign in with their registration number and this password, then choose their own. Faculty accounts each get their own temporary password.",
        keys: ["student.defaultPassword"],
      },
      {
        title: "Authentication",
        hint: "Controls sign-in attempts, lockouts, and session length.",
        keys: [
          "security.maximumLoginAttempts",
          "security.accountLockoutDurationMinutes",
          "security.sessionExpiryMinutes",
        ],
      },
      {
        title: "Password policy",
        hint: "Applies to account creation and password changes.",
        keys: [
          "security.requirePasswordChangeOnFirstLogin",
          "security.minimumPasswordLength",
          "security.allowSelfServicePasswordReset",
        ],
      },
    ],
  },
];

const LABELS: Record<string, string> = {
  "student.defaultPassword": "Default student password",
  "finance.bankName": "Bank name",
  "finance.bankBranch": "Branch",
  "finance.bankAccount": "Account number / IBAN",
  "finance.paymentChannel": "Payment channel",
  "finance.booksClosedThrough": "Books closed through",
  "academic.defaultProgramDuration": "Program duration (years)",
  "academic.defaultSectionCapacity": "Default section capacity",
  "allocation.maxPerFacultyPerSession": "Max allocations per faculty / session",
  "enrollment.allowExtraCourseEnrollment": "Allow extra course enrollment",
  "enrollment.allowReappearEnrollment": "Allow reappear enrollment",
  "security.maximumLoginAttempts": "Max failed login attempts",
  "security.accountLockoutDurationMinutes": "Lockout duration (minutes)",
  "security.sessionExpiryMinutes": "Session expiry (minutes)",
  "security.requirePasswordChangeOnFirstLogin": "Require password change on first sign-in",
  "security.minimumPasswordLength": "Minimum password length",
  "security.allowSelfServicePasswordReset": "Allow self-service password reset",
  "institution.name": "Institution name",
  "institution.logo": "Institution logo",
  "institution.affiliations": "Affiliations",
  "institution.address": "Address",
  "institution.contactEmail": "Contact email",
  "institution.contactPhone": "Contact phone",
  "institution.websiteUrl": "Website",
  "institution.timezone": "Timezone",
  "institution.dateFormat": "Date format",
  "institution.currency": "Currency",
};

const labelFor = (key: string) =>
  LABELS[key] ??
  key
    .split(".")
    .at(-1)!
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase());

const isTabKey = (value: string | null): value is TabDef["key"] =>
  TABS.some((tab) => tab.key === value);

const SELECT_OPTIONS: Record<string, string[]> = {
  "institution.dateFormat": ["DD-MM-YYYY", "MM-DD-YYYY", "YYYY-MM-DD"],
  "institution.currency": ["PKR", "USD", "GBP", "EUR"],
};

export default function SystemSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab = isTabKey(rawTab) ? rawTab : "institution";

  const [groups, setGroups] = useState<GroupedSettings>({});
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [snapshot, setSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<GroupedSettings>("/system-settings");
      const next = Object.fromEntries(
        Object.values(data)
          .flat()
          .map((setting) => [setting.key, setting.value ?? ""]),
      );
      setGroups(data);
      setValues(next);
      setSnapshot(JSON.stringify(next));
      setError("");
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message ?? "Could not load system settings.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const allSettings = useMemo(() => Object.values(groups).flat(), [groups]);
  const byKey = useMemo(
    () => new Map(allSettings.map((setting) => [setting.key, setting])),
    [allSettings],
  );

  const dirty = snapshot !== "" && JSON.stringify(values) !== snapshot;

  const selectTab = (next: TabDef["key"]) => {
    setMessage("");
    if (next === "institution") setSearchParams({});
    else setSearchParams({ tab: next });
  };

  const setValue = (key: string, value: unknown) =>
    setValues((current) => ({ ...current, [key]: value }));

  const previewVoucherTemplate = () => {
    setError("");
    void openPreviewDocument(
      () =>
        apiClient
          .get<string>("/finance/vouchers/template-preview", {
            responseType: "text",
          })
          .then((response) => String(response.data)),
      (msg) => setError(msg),
    );
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    const settings = allSettings
      .filter((item) => item.key !== "institution.logo")
      .filter((item) => !item.sensitive || String(values[item.key] ?? "").length > 0)
      .map((item) => ({ key: item.key, value: values[item.key] }));
    try {
      await apiClient.patch("/system-settings/bulk", { settings });
      await queryClient.invalidateQueries({ queryKey: ["institution-config"] });
      await load();
      setMessage("Settings saved.");
    } catch (err) {
      setError(
        (
          err as { response?: { data?: { message?: string | string[] } } }
        ).response?.data?.message?.toString() ?? "Could not save system settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renderField = (key: string) => {
    const setting = byKey.get(key);
    if (!setting) return null;
    const label = labelFor(key);
    const value = values[key];
    const hint = setting.description;

    if (setting.key === "institution.logo") {
      return (
        <label className="field-label" key={key}>
          {label}
          <input
            className="field-control"
            value={String(value ?? "")}
            disabled
            placeholder="Not configured"
          />
          <span className="field-hint">
            Logo upload will be available when shared file storage is implemented.
          </span>
        </label>
      );
    }

    if (typeof setting.value === "boolean") {
      return (
        <label className="switch-field" key={key}>
          <span className="switch-field__copy">
            <span className="switch-field__label">{label}</span>
            <span className="field-hint">{hint}</span>
          </span>
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => setValue(key, event.target.checked)}
          />
        </label>
      );
    }

    const options = SELECT_OPTIONS[setting.key];
    if (options) {
      return (
        <label className="field-label" key={key}>
          {label}
          <select
            className="field-control"
            value={String(value ?? "")}
            onChange={(event) => setValue(key, event.target.value)}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span className="field-hint">{hint}</span>
        </label>
      );
    }

    if (setting.key === "institution.affiliations") {
      return (
        <label className="field-label" key={key}>
          {label}
          <textarea
            className="field-control"
            rows={2}
            value={String(value ?? "")}
            onChange={(event) => setValue(key, event.target.value)}
          />
          <span className="field-hint">{hint}</span>
        </label>
      );
    }

    if (setting.sensitive) {      return (
        <label className="field-label" key={key}>
          {label}
          <span className="settings-password">
            <input
              className="field-control"
              type={passwordVisible ? "text" : "password"}
              value={String(value ?? "")}
              autoComplete="new-password"
              placeholder="Not set: students cannot be added yet"
              onChange={(event) => setValue(key, event.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              {passwordVisible ? (
                <VisibilityOffRounded sx={{ fontSize: 18 }} />
              ) : (
                <VisibilityRounded sx={{ fontSize: 18 }} />
              )}
            </button>
          </span>
          <span className="field-hint">{hint}</span>
        </label>
      );
    }

    const numeric = typeof setting.value === "number";

    return (
      <label className="field-label" key={key}>
        {label}
        <input
          className="field-control"
          type={
            numeric ? "number" : key === "finance.booksClosedThrough" ? "date" : "text"
          }
          min={numeric ? 1 : undefined}
          step={numeric ? 1 : undefined}
          value={String(value ?? "")}
          onChange={(event) =>
            setValue(key, numeric ? Number(event.target.value) : event.target.value)
          }
        />
        <span className="field-hint">{hint}</span>
      </label>
    );
  };

  const currentTab = TABS.find((item) => item.key === tab) ?? TABS[0];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>System Settings</h1>
          <div className="today">
            Institution defaults and the rules used by account, academic, and
            enrollment workflows.
          </div>
        </div>
        <div className="inline-actions">
          {dirty && <span className="meta">Unsaved changes</span>}
          <button
            type="button"
            className="btn"
            onClick={() => void save()}
            disabled={saving || loading}
          >
            <SaveRounded sx={{ fontSize: 18 }} />
            {saving ? (
              <ButtonLoader label="Saving settings">Saving…</ButtonLoader>
            ) : (
              "Save changes"
            )}
          </button>
        </div>
      </div>

      {message && (
        <div className="notice success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <CardSkeleton count={2} label="Loading settings" />
          <div className="card">
            <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <Skeleton width="24%" height={9} />
                  <Skeleton height={34} />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <nav className="acad-nav-tabs" role="tablist" aria-label="Settings sections">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                className={`acad-nav-tab${tab === item.key ? " acad-nav-tab--active" : ""}`}
                onClick={() => selectTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="settings-body" role="tabpanel">
            {currentTab.sections.map((section) => (
              <section className="settings-section" key={section.title}>
                <div className="settings-section__head">
                  <div>
                    <h2 className="settings-section__title">{section.title}</h2>
                    {section.hint && (
                      <p className="settings-section__hint">{section.hint}</p>
                    )}
                  </div>
                  {section.action === "voucher-preview" && (
                    <button
                      type="button"
                      className="btn secondary small"
                      onClick={previewVoucherTemplate}
                    >
                      <ReceiptLongRounded sx={{ fontSize: 16 }} />
                      Preview voucher template
                    </button>
                  )}
                </div>
                <div className="settings-grid">
                  {section.keys.map(renderField)}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
