export type InitializationEntityKey = "faculty" | "students" | "courses";

export type InitializationStepKey = "academic" | "people" | "courses";

export type WizardStepKey = InitializationStepKey | "review" | "final";

export type InitializationRunStatus =
  | "IN_PROGRESS"
  | "READY"
  | "RUNNING"
  | "FAILED"
  | "COMPLETED";

export interface SchemaField {
  key: string;
  label: string;
  type: "string" | "date" | "int" | "boolean" | "enum";
  required: boolean;
  enumValues: string[] | null;
  min: number | null;
  max: number | null;
  hint: string | null;
}

export interface SchemaEntity {
  key: InitializationEntityKey;
  label: string;
  singular: string;
  step: InitializationStepKey;
  purpose: string;
  fields: SchemaField[];
}

export interface InitializationSchema {
  academic: {
    yearStatuses: string[];
    sessionStatuses: string[];
    batchStatuses: string[];
    semesters: Array<{ id: string; number: number }>;
  };
  entities: SchemaEntity[];
  steps: Array<{
    key: InitializationStepKey;
    label: string;
    entities: InitializationEntityKey[];
  }>;
}

export interface AcademicSessionEntry {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

export interface AcademicYearEntry {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  batch: {
    currentSemester: number;
    status: string;
  };
  sessions: AcademicSessionEntry[];
}

export interface AcademicYearInput {
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  batch: {
    currentSemester: number;
    status: string;
  };
  sessions: Array<{
    name: string;
    startDate: string;
    endDate: string;
    status: string;
  }>;
}

export interface RowValidation {
  id: string;
  label: string;
  values: Record<string, string | null>;
  errors: string[];
  warnings: string[];
  valid: boolean;
}

export interface EntityValidation {
  entity: InitializationEntityKey;
  label: string;
  total: number;
  valid: number;
  invalid: number;
  warningMessages: number;
  datasetErrors: string[];
  datasetWarnings: string[];
  rows: RowValidation[];
}

export interface AcademicSessionValidation {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  errors: string[];
  warnings: string[];
}

export interface AcademicYearValidation {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  batch: {
    currentSemester: number;
    status: string;
  };
  sessions: AcademicSessionValidation[];
  errors: string[];
  warnings: string[];
  valid: boolean;
}

export interface AcademicValidation {
  label: string;
  total: number;
  valid: number;
  invalid: number;
  warningMessages: number;
  entries: AcademicYearValidation[];
}

export interface ValidationSummary {
  generatedAt: string;
  academic: AcademicValidation;
  entities: Record<InitializationEntityKey, EntityValidation>;
  totals: {
    total: number;
    valid: number;
    invalid: number;
    warnings: number;
  };
  canCommit: boolean;
  blockingReasons: string[];
  notices: string[];
}

export interface EntityImportResult {
  entity: string;
  label: string;
  total: number;
  created: number;
  skipped: number;
  failed: number;
  errors: Array<{ label: string; message: string }>;
}

export interface ImportReport {
  startedAt: string;
  completedAt: string;
  success: boolean;
  academic: EntityImportResult;
  entities: Record<InitializationEntityKey, EntityImportResult>;
}

export interface StepStatus {
  key: InitializationStepKey;
  label: string;
  required: boolean;
  skipped: boolean;
  complete: boolean;
  entities: Array<{
    entity: InitializationEntityKey;
    label: string;
    rows: number;
  }>;
}

export interface InitializationStatus {
  run: {
    id: string;
    status: InitializationRunStatus;
    activeStep: InitializationStepKey;
    startedAt: string;
    validatedAt: string | null;
    completedAt: string | null;
    lastError: string | null;
    skipped: string[];
    progress: Record<string, { processed: number; total: number }> | null;
  } | null;
  completed: boolean;
  academic: AcademicYearEntry[];
  steps: StepStatus[];
  validation: ValidationSummary | null;
  importResult: ImportReport | null;
  existingData: Record<string, number>;
  canStart: boolean;
  canCommit: boolean;
}

export interface EntityPreview {
  entity: InitializationEntityKey;
  label: string;
  headerLabels: Record<string, string>;
  headers: string[];
  unmappedHeaders: string[];
  fileRowCount: number;
  rowCount: number;
  datasetErrors: string[];
  datasetWarnings: string[];
  rows: RowValidation[];
}
