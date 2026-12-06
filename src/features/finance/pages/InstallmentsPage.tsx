import { useEffect, useState, type CSSProperties } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";
import StudentPicker from "../components/StudentPicker";
import {
  useSplitInstallments,
  useStudentFeeHistory,
} from "../hooks/useFinanceQueries";
import type {
  StudentFeeRecord,
  StudentSearchRow,
} from "../../../api/finance";

const money = (v: string | number) => Number(v).toLocaleString("en-PK");
const d10 = (v?: string | null) => (v ? v.slice(0, 10) : "—");
const paisa = (v: string | number) => Math.round(Number(v) * 100);

const stepTitle: CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  color: "var(--green-900)",
  margin: "0 0 10px",
};

const faint: CSSProperties = { fontSize: 12, color: "var(--ink-soft)" };

function outstandingPaisa(r: StudentFeeRecord): number {
  return Math.max(
    0,
    paisa(r.netAmount) + paisa(r.fineAmount) - paisa(r.paidAmount),
  );
}

/**
 * Even split in WHOLE rupees — an installment is never quoted in paisa. The
 * last part absorbs the spare rupees and any odd paisa the total carries, so
 * the parts always add up to the outstanding fee exactly.
 */
function evenSplit(totalPaisa: number, count: number): number[] {
  const wholeRupees = Math.floor(totalPaisa / 100);
  const leftoverPaisa = totalPaisa - wholeRupees * 100;
  const base = Math.floor(wholeRupees / count);
  const extraRupees = wholeRupees - base * count;

  const parts = new Array<number>(count).fill(base * 100);
  for (let i = count - extraRupees; i < count; i++) parts[i] += 100;
  parts[count - 1] += leftoverPaisa;
  return parts;
}

/** Input/display value: no decimal places unless the amount really has paisa. */
function amountValue(partPaisa: number): string {
  return partPaisa % 100 === 0
    ? String(partPaisa / 100)
    : (partPaisa / 100).toFixed(2);
}

export default function InstallmentsPage() {
  const [picked, setPicked] = useState<StudentSearchRow | null>(null);
  const [recordId, setRecordId] = useState("");
  const [count, setCount] = useState<2 | 3>(2);
  const [amounts, setAmounts] = useState<string[]>([]);
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  const history = useStudentFeeHistory(picked?.id ?? null);
  const rows = history.data?.data ?? [];
  const selected = rows.find((r) => r.id === recordId) ?? null;
  const split = useSplitInstallments();

  const outstanding = selected ? outstandingPaisa(selected) : 0;
  const existing = selected?.installments ?? [];
  // Installments that already carry money are frozen — only the unpaid tail is
  // re-planned, so custom amounts are not possible then.
  const frozenRows = existing.filter(
    (i) => paisa(i.paidAmount) > 0 || i.status === "PAID",
  );
  const customAllowed = frozenRows.length === 0;

  const applyCount = (next: 2 | 3) => {
    setCount(next);
    setAmounts(evenSplit(outstanding, next).map(amountValue));
  };

  // Seed the plan whenever the fee (or its outstanding balance) changes.
  useEffect(() => {
    if (!selected) return;
    const initial = selected.installmentCount >= 2 && selected.installmentCount <= 3
      ? (selected.installmentCount as 2 | 3)
      : 2;
    setCount(initial);
    setAmounts(evenSplit(outstandingPaisa(selected), initial).map(amountValue));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordId]);

  const sumPaisa = amounts.reduce(
    (sum, a) => sum + (a === "" ? 0 : Math.round(Number(a) * 100)),
    0,
  );
  const mismatch = selected !== null && sumPaisa !== outstanding;

  const save = async () => {
    if (!selected) return;
    try {
      const parts = await split.mutateAsync({
        recordId: selected.id,
        payload: customAllowed
          ? { count, amounts: amounts.map((a) => Number(a)) }
          : { count },
      });
      setSnack({
        msg: `Installment plan saved — ${parts
          .map((p) => `${p.sequence}. PKR ${money(p.amount)}`)
          .join(" · ")}`,
        severity: "success",
      });
    } catch (e) {
      setSnack({
        msg:
          (e as { message?: string })?.message ??
          "Could not save the installment plan",
        severity: "error",
      });
    }
  };

  const canSave =
    !!selected &&
    outstanding > 0 &&
    !mismatch &&
    amounts.length === count &&
    !split.isPending;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Installments</h1>
          <div className="today">
            A student who cannot pay the fee at once gets it split into two or
            three parts. The parts always add up to the outstanding amount.
          </div>
        </div>
      </div>

      {/* ── 1 · Select student ── */}
      <div className="card">
        <div className="card-body">
          <div style={stepTitle}>1 · Select student</div>
          <StudentPicker
            active
            picked={picked}
            onPick={(s) => {
              setPicked(s);
              setRecordId("");
            }}
          />
        </div>
      </div>

      {/* ── 2 · Fee to split ── */}
      {picked && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-body">
            <div style={stepTitle}>
              2 · Fee to split — {picked.fullName} ({picked.stdRegNumber})
            </div>

            {history.isFetching && <div style={faint}>Loading fees…</div>}

            {!history.isFetching && rows.length === 0 && (
              <div className="notice">
                This student has no fee records yet — the admin assigns the
                batch fee plan first.
              </div>
            )}

            {rows.length > 0 && (
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th></th>
                      <th>Plan</th>
                      <th>Total</th>
                      <th>Paid</th>
                      <th>Outstanding</th>
                      <th>Current parts</th>
                      <th>Due date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const due = outstandingPaisa(r);
                      const payable = due > 0 && r.status !== "CANCELLED";
                      return (
                        <tr
                          key={r.id}
                          onClick={() => payable && setRecordId(r.id)}
                          style={{ cursor: payable ? "pointer" : "default" }}
                        >
                          <td style={{ width: 36 }}>
                            <input
                              type="radio"
                              name="installment-fee-record"
                              disabled={!payable}
                              checked={recordId === r.id}
                              onChange={() => setRecordId(r.id)}
                            />
                          </td>
                          <td>{r.batchFeePlan?.name ?? "Fee"}</td>
                          <td>{money(r.totalAmount)}</td>
                          <td>{money(r.paidAmount)}</td>
                          <td>
                            <strong>{money(due / 100)}</strong>
                          </td>
                          <td>{r.installmentCount}</td>
                          <td>{d10(r.dueDate)}</td>
                          <td>{r.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 3 · Installment plan ── */}
      {selected && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-body">
            <div style={stepTitle}>3 · Installment plan</div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Outstanding to split</div>
                <div className="kpi-value">PKR {money(outstanding / 100)}</div>
                <div className="kpi-sub">
                  Paid so far PKR {money(selected.paidAmount)}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Current plan</div>
                <div className="kpi-value">{selected.installmentCount} part(s)</div>
                <div className="kpi-sub">
                  {existing.length} installment row(s) on this fee
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Number of installments</div>
                <div className="kpi-value">{count}</div>
                <div className="kpi-sub">Two or three — never more</div>
              </div>
            </div>

            <div className="action-row" style={{ marginBottom: 14 }}>
              {([2, 3] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={n === count ? "btn" : "btn secondary"}
                  onClick={() => applyCount(n)}
                >
                  {n === 2 ? "2 installments" : "3 installments"}
                </button>
              ))}
              <button
                type="button"
                className="btn secondary"
                onClick={() => setAmounts(evenSplit(outstanding, count).map(amountValue))}
              >
                Split evenly
              </button>
            </div>

            <div className="toolbar-grid four-col">
              {Array.from({ length: count }).map((_, index) => (
                <label key={index} className="field-label">
                  {index + 1}. installment (PKR)
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    step="1"
                    value={amounts[index] ?? ""}
                    disabled={!customAllowed}
                    onChange={(e) =>
                      setAmounts((prev) => {
                        const next = [...prev];
                        next[index] = e.target.value;
                        return next;
                      })
                    }
                  />
                </label>
              ))}
            </div>

            {frozenRows.length > 0 && (
              <div className="notice" style={{ marginTop: 14 }}>
                {frozenRows.length} installment(s) already have money against
                them and stay untouched — the remaining{" "}
                {count - frozenRows.length} part(s) are split evenly from the
                outstanding balance.
              </div>
            )}

            {mismatch && (
              <div
                className="notice error"
                style={{ marginTop: 14, marginBottom: 0 }}
              >
                The parts add up to PKR {money(sumPaisa / 100)} but the
                outstanding fee is PKR {money(outstanding / 100)}. Adjust them
                so the whole fee is covered.
              </div>
            )}

            {!mismatch && (
              <div
                className="notice success"
                style={{ marginTop: 14, marginBottom: 0 }}
              >
                {amounts
                  .map((a, i) => `${i + 1}. PKR ${money(Number(a))}`)
                  .join(" · ")}{" "}
                — fully covers the outstanding fee.
              </div>
            )}

            <div className="action-row" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn"
                disabled={!canSave}
                onClick={save}
              >
                {split.isPending ? "Saving…" : "Save installment plan"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Snackbar
        open={!!snack}
        autoHideDuration={5000}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack(null)}
          severity={snack?.severity ?? "info"}
          variant="filled"
        >
          {snack?.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
