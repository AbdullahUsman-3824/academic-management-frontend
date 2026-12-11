import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useSession,
  useUpdateSession,
  useYears,
} from "../../../hooks/useAcademicQueries";
import { SessionForm } from "../../../components/academics/SessionForm";
import { AcademicSessionStatus } from "../../../types/academics.types";
import { adminPaths } from "../../../data/navData";
import { BackButton } from "../../../components/BackButton";
import { Skeleton } from "../../../../../components/loading";
import {
  EMPTY_SESSION_FORM,
  toInputDate,
  validateSessionForm,
} from "../../../helpers/academic.helpers";
import type { SessionFormValues } from "../../../helpers/academic.helpers";
import { extractErrorMessage } from "../../../helpers/student.helpers";

export default function SessionEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session, isLoading, isError } = useSession(id ?? null);
  const { data: yearsData } = useYears("all");
  const update = useUpdateSession();

  const [values, setValues] = useState<SessionFormValues>(EMPTY_SESSION_FORM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      setValues({
        name: session.name,
        academicYearId: session.academicYearId,
        startDate: toInputDate(session.startDate),
        endDate: toInputDate(session.endDate),
      });
    }
  }, [session]);

  const goBack = () => navigate(adminPaths.academicsSessions);

  const submit = () => {
    if (!id || !session) return;
    const canEditDates =
      session.status === AcademicSessionStatus.UPCOMING ||
      session.status === AcademicSessionStatus.INACTIVE;
    const problem = validateSessionForm(values);
    if (problem) return setError(problem);
    setError(null);

    // NOTE: no status here — use Activate / Complete on the sessions list.
    update.mutate(
      {
        id,
        dto: {
          name: values.name.trim(),
          ...(canEditDates && {
            academicYearId: values.academicYearId,
            startDate: values.startDate,
            endDate: values.endDate,
          }),
        },
      },
      {
        onSuccess: goBack,
        onError: (err) =>
          setError(extractErrorMessage(err, "Failed to update session.")),
      },
    );
  };

  return (
    <div className="card" style={{ margin: 16 }}>
      <div className="card-head">
        <h2>Edit Session</h2>
        <BackButton onClick={goBack} />
      </div>
      <div className="card-body">
        {isError ? (
          <p style={{ color: "crimson" }}>Failed to load session.</p>
        ) : isLoading || !session ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }} aria-busy="true">
            <Skeleton width="28%" height={10} />
            <Skeleton height={34} />
            <Skeleton width="28%" height={10} />
            <Skeleton height={34} />
            <Skeleton width={150} height={34} />
          </div>
        ) : (
          <SessionForm
            values={values}
            years={yearsData ?? []}
            onChange={(field, value) =>
              setValues((prev) => ({ ...prev, [field]: value }))
            }
            onSubmit={submit}
            onCancel={goBack}
            submitting={update.isPending}
            error={error}
            readonlyDates={
              session.status !== AcademicSessionStatus.UPCOMING &&
              session.status !== AcademicSessionStatus.INACTIVE
            }
          />
        )}
      </div>
    </div>
  );
}
