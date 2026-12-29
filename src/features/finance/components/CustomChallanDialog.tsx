import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import type { StudentFeeRecord } from "../../../api/finance";
import { ButtonLoader } from "../../../components/loading";
import {
  formatInstitutionCurrency,
  institutionDateKey,
} from "../../../shared/institution/InstitutionSettingsProvider";
import { errorText } from "../errorText";
import {
  useFeeRecord,
  useIssueCustomVoucher,
  useReissuePreview,
} from "../hooks/useFinanceQueries";

const paisa = (v: string | number) => Math.round(Number(v) * 100);
const money = (v: number) => formatInstitutionCurrency(v / 100);
const remaining = (i: {
  amount: string;
  fineAmount: string;
  paidAmount: string;
}) => Math.max(0, paisa(i.amount) + paisa(i.fineAmount) - paisa(i.paidAmount));

/**
 * A challan for the amount one student can pay now. The rest of the fee moves
 * to the other installments; the server does the same calculation again.
 */
export default function CustomChallanDialog({
  record: summaryRow,
  studentName,
  onClose,
  onIssued,
}: {
  record: StudentFeeRecord;
  studentName: string;
  onClose: () => void;
  onIssued: (message: string) => void;
}) {
  const detail = useFeeRecord(summaryRow.id);
  const issue = useIssueCustomVoucher();
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const record = detail.data ?? summaryRow;
  const installments = [...(record.installments ?? [])].sort(
    (a, b) => a.sequence - b.sequence,
  );
  const target = installments.find((i) => remaining(i) > 0);
  const live = (record.vouchers ?? []).find(
    (v) =>
      (v.status === "ISSUED" || v.status === "EXPIRED") &&
      (!v.installmentId || v.installmentId === target?.id),
  );

  // An overdue challan brings its late fine along when it is replaced.
  const late =
    !!live?.dueDate &&
    institutionDateKey(live.dueDate) < institutionDateKey(new Date());
  const preview = useReissuePreview(late ? live.id : null);
  const recordDue = remaining({ ...record, amount: record.netAmount });
  const replacedDue = live?.installmentId && target ? remaining(target) : recordDue;
  const lateFine = preview.data
    ? Math.max(0, paisa(preview.data.totalAmount) - replacedDue)
    : 0;

  const outstanding = recordDue + lateFine;
  const planned = target ? remaining(target) + lateFine : 0;
  const entered = paisa(amount);
  const problem =
    amount.trim() === ""
      ? null
      : !/^\d+(\.\d{1,2})?$/.test(amount.trim()) || entered <= 0
        ? "Enter an amount greater than zero, with at most 2 decimals."
        : entered > outstanding
          ? `The amount cannot be more than the outstanding ${money(outstanding)}.`
          : null;

  const later = installments.filter((i) => target && i.sequence > target.sequence);
  const next =
    later.find((i) => remaining(i) > 0) ??
    later.find((i) => paisa(i.amount) + paisa(i.fineAmount) + paisa(i.paidAmount) === 0);
  const difference = planned - entered;
  const effect =
    difference > 0
      ? next
        ? `The other ${money(difference)} moves to installment ${next.sequence}, which becomes ${money(remaining(next) + difference)}.`
        : `The other ${money(difference)} becomes a new installment ${installments.length + 1}.`
      : difference < 0
        ? `The extra ${money(-difference)} is taken off the other installments.`
        : "This is the planned amount; the other installments stay as they are.";

  const loading = detail.isLoading || (late && preview.isLoading);
  const busy = issue.isPending;
  const ready =
    !loading && !!target && amount.trim() !== "" && !problem && !!dueDate;

  const submit = async () => {
    if (!target) return;
    setError(null);
    try {
      const voucher = await issue.mutateAsync({
        studentFeeRecordId: record.id,
        installmentId: target.id,
        amount: entered / 100,
        dueDate,
        reason: reason.trim() || undefined,
      });
      onIssued(
        `Challan ${voucher.voucherNo} issued for ${money(entered)}. ${money(outstanding - entered)} remains.`,
      );
    } catch (e) {
      setError(errorText(e, "Could not issue the challan."));
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Challan for another amount</DialogTitle>
      <DialogContent dividers>
        <div style={{ display: "grid", gap: 16 }}>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, fontSize: 13 }}
          >
            <span>Student</span>
            <b>{studentName}</b>
            <span>Total outstanding</span>
            <b>{loading ? "…" : money(outstanding)}</b>
            {lateFine > 0 && (
              <>
                <span>Including new late fine</span>
                <b>{money(lateFine)}</b>
              </>
            )}
            <span>
              {target ? `Planned for installment ${target.sequence}` : "Planned now"}
            </span>
            <b>{loading ? "…" : money(planned)}</b>
          </div>
          {detail.isError && (
            <Alert severity="error">Could not load this fee record.</Alert>
          )}
          {live && (
            <Alert severity="warning">
              This replaces challan {live.voucherNo}. The old one can no longer be paid.
            </Alert>
          )}
          <TextField
            label="Amount the student will pay"
            size="small"
            required
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={busy}
            error={!!problem}
            helperText={problem ?? (amount.trim() && !loading ? effect : " ")}
            slotProps={{ htmlInput: { inputMode: "decimal", autoComplete: "off" } }}
          />
          <TextField
            label="Due date"
            type="date"
            size="small"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={busy}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Reason (optional)"
            size="small"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={busy}
            helperText="Kept in the audit log."
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          {error && <Alert severity="error">{error}</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void submit()} disabled={busy || !ready}>
          {busy ? (
            <ButtonLoader label="Issuing challan">Issuing…</ButtonLoader>
          ) : (
            "Issue challan"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
