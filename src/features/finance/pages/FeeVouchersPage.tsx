import { formatInstitutionCurrency, formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";
import { useEffect, useState, type MouseEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Menu,
  MenuItem,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  type AlertColor,
} from "@mui/material";
import {
  CloseRounded as CloseIcon,
  MoreVertRounded as MoreIcon,
  ReceiptLongRounded as ReceiptIcon,
} from "@mui/icons-material";
import ConfirmationDialog from "../../../components/modals/ConfirmationDialog";
import {
  useActiveAcademicSession,
  useAssignSession,
  useAssignmentPreview,
  useBatchOptions,
  useCancelVoucher,
  useFeeRecord,
  useFeeRecords,
  useIssueVoucher,
  usePayments,
  useReissuePreview,
  useReissueVoucher,
  useSections,
  useSemesterOptions,
  useSplitInstallments,
} from "../hooks/useFinanceQueries";
import CustomChallanDialog from "../components/CustomChallanDialog";
import { openPrintDocument } from "../components/printDocument";
import StatusBadge, { type BadgeTone } from "../components/StatusBadge";
import { ButtonLoader, Skeleton, TableSkeleton } from "../../../components/loading";
import type { ActiveAcademicSession } from "../../../api/academics";
import {
  vouchersApi,
  type AssignSessionResult,
  type FeeInstallment,
  type FeeRecordStatus,
  type StudentFeeRecord,
  type VoucherStatus,
} from "../../../api/finance";

type VoucherInfo = NonNullable<StudentFeeRecord["vouchers"]>[number];

const money = (v: string | number | null | undefined) => formatInstitutionCurrency(v);

const d10 = (v?: string | null) => formatInstitutionDate(v);

const apiErrorMessage = (e: unknown): string => {
  const err = e as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const m = err?.response?.data?.message;
  if (Array.isArray(m)) return m.join(", ");
  if (typeof m === "string" && m) return m;
  return err?.message ?? "Something went wrong.";
};

type ChipColor =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "error"
  | "info"
  | "warning";

type EffectiveVoucherStatus = "NOT_ISSUED" | VoucherStatus;

const VOUCHER_STATUS: Record<
  EffectiveVoucherStatus,
  { label: string; color: ChipColor }
> = {
  NOT_ISSUED: { label: "Not issued", color: "default" },
  ISSUED: { label: "Issued", color: "info" },
  PAID: { label: "Paid", color: "success" },
  EXPIRED: { label: "Expired", color: "error" },
  CANCELLED: { label: "Cancelled", color: "default" },
  REISSUED: { label: "Reissued", color: "warning" },
};

const PAYMENT_STATUS: Record<string, { label: string; color: ChipColor }> = {
  PENDING: { label: "Pending", color: "warning" },
  PARTIAL: { label: "Partially paid", color: "warning" },
  PAID: { label: "Paid", color: "success" },
  OVERDUE: { label: "Overdue", color: "error" },
  CANCELLED: { label: "Cancelled", color: "default" },
};

const CHIP_TONE: Record<ChipColor, BadgeTone> = {
  default: "neutral",
  primary: "info",
  secondary: "neutral",
  success: "ok",
  info: "info",
  warning: "warn",
  error: "bad",
};

const studentName = (record: StudentFeeRecord) =>
  [record.student?.firstName, record.student?.lastName]
    .filter(Boolean)
    .join(" ") || "—";

const batchName = (record: StudentFeeRecord) =>
  record.student?.batch?.name ?? record.batchFeePlan?.name ?? "—";

const STATUS_FILTERS: Array<{ value: "all" | FeeRecordStatus; label: string }> =
  [
    { value: "all", label: "All payment statuses" },
    { value: "PENDING", label: "Pending" },
    { value: "PARTIAL", label: "Partially paid" },
    { value: "PAID", label: "Paid" },
    { value: "OVERDUE", label: "Overdue" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

const VOUCHER_FILTERS: Array<{
  value: EffectiveVoucherStatus | "all";
  label: string;
}> = [
  { value: "all", label: "All voucher statuses" },
  { value: "NOT_ISSUED", label: "Not issued" },
  { value: "ISSUED", label: "Issued" },
  { value: "PAID", label: "Paid" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
];

function effectiveForVoucher(voucher: VoucherInfo): VoucherStatus {
  if (
    voucher.status === "ISSUED" &&
    voucher.dueDate &&
    new Date(voucher.dueDate).getTime() < Date.now()
  ) {
    return "EXPIRED";
  }
  return voucher.status;
}

/** One row per student, focused on the installment that is due next. */
interface VoucherRow {
  key: string;
  record: StudentFeeRecord;
  installment: FeeInstallment | null;
  voucher: VoucherInfo | null;
  effective: EffectiveVoucherStatus;
}

const installmentRemaining = (installment: FeeInstallment) =>
  Math.round(Number(installment.amount) * 100) +
  Math.round(Number(installment.fineAmount) * 100) -
  Math.round(Number(installment.paidAmount) * 100);

function buildRow(record: StudentFeeRecord): VoucherRow {
  const installments = record.installments ?? [];
  const vouchers = record.vouchers ?? [];

  const liveFor = (installmentId: string | null) => {
    // A challan for the whole fee covers every installment.
    const candidates = vouchers.filter(
      (v) => !v.installmentId || v.installmentId === installmentId,
    );
    // Latest first (backend orders by createdAt desc): prefer the challan that
    // is still in play, falling back to a cancelled one so the row shows why.
    const live = candidates.find(
      (v) => v.status !== "CANCELLED" && v.status !== "REISSUED",
    );
    return live ?? candidates[0] ?? null;
  };

  // Follow the earliest unpaid installment; once everything is settled keep the
  // last installment so the paid status stays visible on the row.
  const unpaid = installments.filter(
    (i) => i.status !== "PAID" && installmentRemaining(i) > 0,
  );
  const current =
    unpaid[0] ??
    (installments.length > 0 ? installments[installments.length - 1] : null);
  const voucher = liveFor(current?.id ?? null);

  return {
    key: record.id,
    record,
    installment: current,
    voucher,
    effective: voucher ? effectiveForVoucher(voucher) : "NOT_ISSUED",
  };
}

/** Fee and late fine together, as printed on the challan. */
const rowAmount = (row: VoucherRow) =>
  row.installment
    ? Number(row.installment.amount) + Number(row.installment.fineAmount)
    : Number(row.record.netAmount) + Number(row.record.fineAmount);

const rowDueDate = (row: VoucherRow) => row.voucher?.dueDate ?? null;

/** Any fee that still owes something can get a challan for a chosen amount. */
const canCustomise = (record: StudentFeeRecord) =>
  record.status !== "CANCELLED" &&
  (record.installments ?? []).some((i) => installmentRemaining(i) > 0);

const canIssueRow = (row: VoucherRow) => {
  if (row.voucher && row.effective !== "CANCELLED") return false;
  if (row.record.status === "CANCELLED") return false;
  if (row.installment?.status === "PAID") return false;
  return Number(rowAmount(row)) > 0;
};

// ---------------------------------------------------------------------------
// Record details
// ---------------------------------------------------------------------------

function RecordDetailsDialog({
  recordId,
  summaryRow,
  onClose,
  notify,
}: {
  recordId: string;
  summaryRow: StudentFeeRecord;
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const detail = useFeeRecord(recordId);
  const payments = usePayments({ studentFeeRecordId: recordId, limit: 50 });
  const cancel = useCancelVoucher();
  const [reissueTarget, setReissueTarget] = useState<{
    id: string;
    voucherNo: string;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{
    id: string;
    voucherNo: string;
  } | null>(null);

  const record = detail.data;
  const vouchers = record?.vouchers ?? summaryRow.vouchers ?? [];
  const installments = record?.installments ?? summaryRow.installments ?? [];

  const printVoucher = (voucherId: string) =>
    openPrintDocument(
      () => vouchersApi.printHtml(voucherId),
      (msg) => notify(msg, "error"),
    );

  const cancelVoucher = async (voucherId: string, voucherNo: string) => {
    try {
      await cancel.mutateAsync(voucherId);
      notify(`Voucher ${voucherNo} cancelled.`);
    } catch (e) {
      notify(apiErrorMessage(e), "error");
    }
  };

  return (
    <>
      <Dialog open onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pr: 6 }}>
          Fee details — {studentName(summaryRow)}
          <Chip
            size="small"
            label={summaryRow.student?.stdRegNumber ?? "—"}
            sx={{ ml: 1 }}
          />
          <Button
            size="small"
            onClick={onClose}
            sx={{ position: "absolute", right: 8, top: 8, minWidth: 0 }}
            aria-label="Close"
          >
            <CloseIcon />
          </Button>
        </DialogTitle>
        <DialogContent dividers>
          {detail.isLoading && (
            <div className="empty-note">Loading fee details…</div>
          )}
          {detail.isError && (
            <Alert severity="error">Could not load this fee record.</Alert>
          )}

          {record && (
            <>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1,
                  mb: 2,
                  fontSize: 13,
                }}
              >
                <div>
                  Batch: <b>{batchName(summaryRow)}</b>
                </div>
                <div>
                  Section:{" "}
                  <b>
                    {summaryRow.studentAcademicRecord?.section?.name ?? "—"}
                  </b>
                </div>
                <div>
                  Semester:{" "}
                  <b>
                    {summaryRow.studentAcademicRecord?.semester?.number ?? "—"}
                  </b>
                </div>
                <div>
                  Session:{" "}
                  <b>
                    {summaryRow.studentAcademicRecord?.academicSession?.name ??
                      "—"}
                  </b>
                </div>
              </Box>

              <div className="table-scroll" style={{ marginBottom: 18 }}>
                <table className="table">
                  <tbody>
                    <tr>
                      <td>Total fee</td>
                      <td>{money(record.totalAmount)}</td>
                      <td>Scholarship</td>
                      <td>{money(record.discountAmount)}</td>
                    </tr>
                    <tr>
                      <td>Payable</td>
                      <td>
                        <b>{money(record.netAmount)}</b>
                      </td>
                      <td>Paid</td>
                      <td>{money(record.paidAmount)}</td>
                    </tr>
                    <tr>
                      <td>Fine</td>
                      <td>{money(record.fineAmount)}</td>
                      <td>Outstanding</td>
                      <td>
                        <b>
                          {money(
                            Number(record.netAmount) +
                              Number(record.fineAmount) -
                              Number(record.paidAmount),
                          )}
                        </b>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: "0 0 8px" }}>Installments</h4>
              <TableContainer sx={{ mb: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Fine</TableCell>
                      <TableCell>Paid</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {installments.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>{i.sequence}</TableCell>
                        <TableCell>{money(i.amount)}</TableCell>
                        <TableCell>{money(i.fineAmount)}</TableCell>
                        <TableCell>{money(i.paidAmount)}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={i.status}
                            color={PAYMENT_STATUS[i.status]?.color ?? "default"}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {installments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5}>
                          <span className="meta">No installments.</span>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <h4 style={{ margin: "0 0 8px" }}>Vouchers</h4>
              <TableContainer sx={{ mb: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Voucher</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Total</TableCell>
                      <TableCell>Due date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {vouchers.map((v) => {
                      const effective = effectiveForVoucher(v);
                      const issued = effective === "ISSUED";
                      return (
                        <TableRow key={v.id}>
                          <TableCell>{v.voucherNo}</TableCell>
                          <TableCell>{v.type}</TableCell>
                          <TableCell>{money(v.totalAmount)}</TableCell>
                          <TableCell>{d10(v.dueDate)}</TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={
                                VOUCHER_STATUS[effective]?.label ?? effective
                              }
                              color={
                                VOUCHER_STATUS[effective]?.color ?? "default"
                              }
                            />
                          </TableCell>
                          <TableCell align="right">
                            {issued && (
                              <Button
                                size="small"
                                onClick={() => printVoucher(v.id)}
                              >
                                Print
                              </Button>
                            )}
                            {effective === "EXPIRED" && (
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() =>
                                  setReissueTarget({
                                    id: v.id,
                                    voucherNo: v.voucherNo,
                                  })
                                }
                              >
                                Reissue
                              </Button>
                            )}
                            {effective === "ISSUED" && (
                              <Button
                                size="small"
                                color="warning"
                                onClick={() =>
                                  setCancelTarget({
                                    id: v.id,
                                    voucherNo: v.voucherNo,
                                  })
                                }
                              >
                                Cancel
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {vouchers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6}>
                          <span className="meta">
                            No voucher issued for this fee record yet.
                          </span>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <h4 style={{ margin: "0 0 8px" }}>Payment history</h4>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Method</TableCell>
                      <TableCell>Reference</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(payments.data?.data ?? []).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{d10(p.paidAt)}</TableCell>
                        <TableCell>{money(p.amount)}</TableCell>
                        <TableCell>{p.method}</TableCell>
                        <TableCell>{p.transactionRef ?? "—"}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={p.status}
                            color={
                              p.status === "VERIFIED"
                                ? "success"
                                : p.status === "REJECTED" ||
                                    p.status === "REVERSED"
                                  ? "error"
                                  : "warning"
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {(payments.data?.data ?? []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5}>
                          <span className="meta">No payments recorded.</span>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>

      {reissueTarget && (
        <ReissueVoucherDialog
          voucher={reissueTarget}
          onClose={() => setReissueTarget(null)}
          notify={notify}
        />
      )}

      <ConfirmationDialog
        open={!!cancelTarget}
        title="Revoke voucher"
        message={
          cancelTarget
            ? `Cancel voucher ${cancelTarget.voucherNo}? The student will no longer be able to pay it, and the record is kept for audit.`
            : ""
        }
        confirmLabel="Revoke voucher"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          const target = cancelTarget;
          setCancelTarget(null);
          if (target) void cancelVoucher(target.id, target.voucherNo);
        }}
      />
    </>
  );
}

function ReissueVoucherDialog({
  voucher,
  onClose,
  notify,
}: {
  voucher: { id: string; voucherNo: string };
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const reissue = useReissueVoucher();
  const preview = useReissuePreview(voucher.id);
  const [dueDate, setDueDate] = useState("");
  const [reason, setReason] = useState("Reissued after expiry");

  const submit = async () => {
    if (!preview.data) return;
    try {
      const res = await reissue.mutateAsync({
        id: voucher.id,
        payload: {
          dueDate,
          fineAmount: Number(preview.data.fineAmount),
          reason: reason.trim() || undefined,
        },
      });
      notify(
        `Reissued ${voucher.voucherNo} as ${res.voucherNo}` +
          (Number(res.fineAmount) > 0
            ? ` · fine ${money(res.fineAmount)}`
            : ""),
      );
      onClose();
    } catch (e) {
      notify(apiErrorMessage(e), "error");
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Reissue voucher {voucher.voucherNo}</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
          {preview.isLoading && (
            <div className="empty-note">Calculating the late fine…</div>
          )}
          {preview.isError && (
            <Alert severity="error">
              Could not calculate the reissue amount.
            </Alert>
          )}
          {preview.data && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 0.75,
                fontSize: 13,
                p: 1.5,
                border: "1px solid var(--line)",
                borderRadius: 1,
              }}
            >
              <span>Amount due</span>
              <b>{money(preview.data.amountDue)}</b>
              <span>Late fine</span>
              <b>{money(preview.data.fineAmount)}</b>
              <span>Total after reissue</span>
              <b>{money(preview.data.totalAmount)}</b>
            </Box>
          )}

          <TextField
            label="New due date"
            type="date"
            size="small"
            required
            slotProps={{ inputLabel: { shrink: true } }}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <TextField
            label="Reason"
            size="small"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!dueDate || reissue.isPending || !preview.data}
          onClick={submit}
        >
          {reissue.isPending ? (
            <ButtonLoader label="Reissuing voucher">Reissuing…</ButtonLoader>
          ) : (
            "Reissue voucher"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function IssueVoucherDialog({
  recordId,
  installmentId,
  title,
  onClose,
  notify,
}: {
  recordId: string;
  installmentId?: string;
  title: string;
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const issue = useIssueVoucher();
  const [dueDate, setDueDate] = useState("");

  const submit = async () => {
    try {
      await issue.mutateAsync({
        studentFeeRecordId: recordId,
        ...(installmentId ? { installmentId } : {}),
        dueDate,
      });
      notify(`${title} issued.`);
      onClose();
    } catch (e) {
      notify(apiErrorMessage(e), "error");
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Issue voucher</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
          <div style={{ fontSize: 13 }}>{title}</div>
          <TextField
            label="Due date"
            type="date"
            size="small"
            required
            slotProps={{ inputLabel: { shrink: true } }}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <div className="meta">
            Every challan issued here carries this deadline. If it is not paid
            by then, it expires and must be reissued with the late fine.
          </div>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!dueDate || issue.isPending}
          onClick={submit}
        >
          {issue.isPending ? (
            <ButtonLoader label="Issuing voucher">Issuing…</ButtonLoader>
          ) : (
            "Issue voucher"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Per-installment vouchers
// ---------------------------------------------------------------------------

function InstallmentVouchersDialog({
  record: summaryRow,
  onClose,
  notify,
}: {
  record: StudentFeeRecord;
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const detail = useFeeRecord(summaryRow.id);
  const [issueTarget, setIssueTarget] = useState<{
    installmentId: string;
    title: string;
  } | null>(null);
  const [reissueTarget, setReissueTarget] = useState<{
    id: string;
    voucherNo: string;
  } | null>(null);

  const record = detail.data ?? summaryRow;
  const installments = record.installments ?? [];
  const vouchers = record.vouchers ?? [];

  const voucherFor = (installmentId: string) => {
    const candidates = vouchers.filter(
      (v) => v.installmentId === installmentId,
    );
    return (
      candidates.find(
        (v) => v.status !== "CANCELLED" && v.status !== "REISSUED",
      ) ??
      candidates[0] ??
      null
    );
  };

  const printVoucher = (voucherId: string) =>
    openPrintDocument(
      () => vouchersApi.printHtml(voucherId),
      (msg) => notify(msg, "error"),
    );

  return (
    <>
      <Dialog open onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>
          Installment vouchers — {studentName(summaryRow)}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ mb: 1.5, fontSize: 13, color: "var(--ink-soft)" }}>
            Bulk generation issues the current installment. Issue the remaining
            installments here when their turn comes.
          </Box>

          {detail.isLoading && (
            <div className="empty-note">Loading installments…</div>
          )}
          {detail.isError && (
            <Alert severity="error">Could not load this fee record.</Alert>
          )}

          {installments.length === 0 ? (
            <div className="empty-note">
              This fee has no installments — issue its voucher from the row
              menu.
            </div>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Payment</TableCell>
                    <TableCell>Voucher</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {installments.map((installment) => {
                    const voucher = voucherFor(installment.id);
                    const effective = voucher
                      ? effectiveForVoucher(voucher)
                      : "NOT_ISSUED";
                    const voucherStatus =
                      VOUCHER_STATUS[effective] ?? VOUCHER_STATUS.NOT_ISSUED;
                    const payment =
                      PAYMENT_STATUS[installment.status] ??
                      PAYMENT_STATUS.PENDING;

                    return (
                      <TableRow key={installment.id}>
                        <TableCell>{installment.sequence}</TableCell>
                        <TableCell>{money(installment.amount)}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={payment.label}
                            color={payment.color}
                          />
                        </TableCell>
                        <TableCell>
                          {voucher ? (
                            <Box
                              sx={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 0.5,
                              }}
                            >
                              <span>{voucher.voucherNo}</span>
                              <Chip
                                size="small"
                                label={voucherStatus.label}
                                color={voucherStatus.color}
                              />
                            </Box>
                          ) : (
                            <span className="meta">—</span>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {installment.status === "PAID" ? (
                            <span className="meta">Settled</span>
                          ) : effective === "ISSUED" && voucher ? (
                            <Button
                              size="small"
                              onClick={() => printVoucher(voucher.id)}
                            >
                              Print
                            </Button>
                          ) : effective === "EXPIRED" && voucher ? (
                            <Button
                              size="small"
                              color="warning"
                              onClick={() =>
                                setReissueTarget({
                                  id: voucher.id,
                                  voucherNo: voucher.voucherNo,
                                })
                              }
                            >
                              Reissue
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              onClick={() =>
                                setIssueTarget({
                                  installmentId: installment.id,
                                  title: `Installment #${installment.sequence} (${studentName(
                                    summaryRow,
                                  )})`,
                                })
                              }
                            >
                              Issue
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>

      {issueTarget && (
        <IssueVoucherDialog
          recordId={record.id}
          installmentId={issueTarget.installmentId}
          title={issueTarget.title}
          onClose={() => setIssueTarget(null)}
          notify={notify}
        />
      )}

      {reissueTarget && (
        <ReissueVoucherDialog
          voucher={reissueTarget}
          onClose={() => setReissueTarget(null)}
          notify={notify}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Installments
// ---------------------------------------------------------------------------

function ManageInstallmentsDialog({
  record,
  onClose,
  notify,
}: {
  record: StudentFeeRecord;
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const split = useSplitInstallments();
  const [splitCount, setSplitCount] = useState<2 | 3 | null>(null);
  const installments = record.installments ?? [];
  const hasVouchers = (record.vouchers ?? []).length > 0;
  const canSplit =
    !hasVouchers &&
    record.status !== "CANCELLED" &&
    installments.length < 3 &&
    installments.length > 0;

  const runSplit = async (count: 2 | 3) => {
    try {
      await split.mutateAsync({
        recordId: record.id,
        payload: { count },
      });
      notify(`Installments split into ${count}.`);
      onClose();
    } catch (e) {
      notify(apiErrorMessage(e), "error");
    }
  };

  return (
    <>
      <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          Installments — {studentName(record)} ({record.student?.stdRegNumber})
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ mb: 1.5, fontSize: 13 }}>
            Payable: <b>{money(record.netAmount)}</b> · Paid:{" "}
            <b>{money(record.paidAmount)}</b> · Outstanding:{" "}
            <b>
              {money(
                Number(record.netAmount) +
                  Number(record.fineAmount) -
                  Number(record.paidAmount),
              )}
            </b>
          </Box>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Paid</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {installments.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.sequence}</TableCell>
                    <TableCell>{money(i.amount)}</TableCell>
                    <TableCell>{money(i.paidAmount)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={i.status}
                        color={PAYMENT_STATUS[i.status]?.color ?? "default"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {hasVouchers && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Cancel the live vouchers before changing the installment plan.
            </Alert>
          )}
          {!hasVouchers && installments.length === 0 && (
            <Alert severity="info" sx={{ mt: 2 }}>
              This fee record has no installment rows.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
          <Button
            disabled={!canSplit || split.isPending}
            onClick={() => setSplitCount(2)}
          >
            Split into 2
          </Button>
          <Button
            disabled={!canSplit || split.isPending}
            onClick={() => setSplitCount(3)}
          >
            Split into 3
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={splitCount !== null}
        title="Change installment plan"
        message={
          splitCount
            ? `Split the outstanding balance into ${splitCount} installments? Paid money is preserved.`
            : ""
        }
        confirmLabel={splitCount ? `Split into ${splitCount}` : "Split"}
        onCancel={() => setSplitCount(null)}
        onConfirm={() => {
          const count = splitCount;
          setSplitCount(null);
          if (count) void runSplit(count);
        }}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Generate vouchers (preview + installments, active session only)
// ---------------------------------------------------------------------------

function GenerateVouchersDialog({
  session,
  onClose,
  notify,
}: {
  session: ActiveAcademicSession;
  onClose: () => void;
  notify: (msg: string, severity?: AlertColor) => void;
}) {
  const preview = useAssignmentPreview(session.id);
  const assign = useAssignSession();
  const [installmentCount, setInstallmentCount] = useState("1");
  const [dueDate, setDueDate] = useState("");
  const [result, setResult] = useState<AssignSessionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = preview.data?.rows ?? [];
  const totals = preview.data?.totals;
  const toIssue = totals?.studentsToIssue ?? 0;

  const skippedReasons = result
    ? Object.entries(
        result.skippedRecords.reduce<Record<string, number>>((acc, row) => {
          acc[row.reason] = (acc[row.reason] ?? 0) + 1;
          return acc;
        }, {}),
      )
    : [];

  const run = async () => {
    setError(null);
    try {
      const res = await assign.mutateAsync({
        academicSessionId: session.id,
        installmentCount: Number(installmentCount),
        generateVouchers: true,
        voucherDueDate: dueDate,
      });
      setResult(res);
      notify(
        `${res.created} new assignment(s), ${res.vouchersIssued} voucher(s) issued.`,
        res.voucherError ? "warning" : "success",
      );
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Generate vouchers — {session.name}</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ mb: 1.5, fontSize: 13, color: "var(--ink-soft)" }}>
          Students are charged from their batch&apos;s active fee structure.
          Already-assigned students keep their fee record; only missing challans
          are generated. A challan is issued for the current installment only —
          the next installment gets its challan once this one is settled.
        </Box>

        {preview.isLoading && (
          <div className="empty-note">Building assignment preview…</div>
        )}
        {preview.isError && (
          <Alert severity="error">
            Could not build the assignment preview.
          </Alert>
        )}

        {preview.data && (
          <>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Semester</th>
                    <th style={{ textAlign: "right" }}>Students</th>
                    <th style={{ textAlign: "right" }}>Assigned</th>
                    <th style={{ textAlign: "right" }}>Challans issued</th>
                    <th style={{ textAlign: "right" }}>Missing challans</th>
                    <th>Structure</th>
                    <th style={{ textAlign: "right" }}>Recurring</th>
                    <th style={{ textAlign: "right" }}>One-time</th>
                    <th style={{ textAlign: "right" }}>Per student</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const ready =
                      row.structureExists && row.structureStatus === "ACTIVE";
                    return (
                      <tr key={`${row.batchId}-${row.semesterNumber ?? "all"}`}>
                        <td>{row.batchName}</td>
                        <td>{row.semesterNumber ?? "—"}</td>
                        <td style={{ textAlign: "right" }}>{row.students}</td>
                        <td style={{ textAlign: "right" }}>{row.assigned}</td>
                        <td style={{ textAlign: "right" }}>
                          {row.studentsWithChallans}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <b>{row.studentsMissingChallans}</b>
                        </td>
                        <td>
                          {ready ? (
                            <Chip size="small" color="success" label="Ready" />
                          ) : row.structureExists ? (
                            <Chip
                              size="small"
                              color="warning"
                              label={row.structureStatus ?? "Not active"}
                            />
                          ) : (
                            <Chip
                              size="small"
                              color="error"
                              label="No structure"
                            />
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {money(row.recurring)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {money(row.oneTime)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {money(row.feePerStudent)}
                        </td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={10} className="empty-note">
                        No students are enrolled in this session yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Box
              sx={{
                mt: 2,
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ fontSize: 13 }}>
                {totals?.students ?? 0} student(s) · {totals?.assigned ?? 0}{" "}
                already assigned · <b>{toIssue}</b> student(s) will receive
                challans
              </Box>

              <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                <TextField
                  size="small"
                  label="Common due date"
                  type="date"
                  required
                  slotProps={{ inputLabel: { shrink: true } }}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={assign.isPending || !!result}
                  sx={{ minWidth: 190 }}
                />
                <TextField
                  select
                  size="small"
                  label="Installments"
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(e.target.value)}
                  disabled={assign.isPending || !!result}
                  sx={{ minWidth: 200 }}
                >
                  <MenuItem value="1">Single payment</MenuItem>
                  <MenuItem value="2">2 installments</MenuItem>
                  <MenuItem value="3">3 installments</MenuItem>
                </TextField>
              </Box>
            </Box>

            {rows.length > 0 && toIssue === 0 && !result && (
              <Alert severity="success" sx={{ mt: 2 }}>
                Every student in this session already has their current challan.
              </Alert>
            )}

            {error && (
              <Alert
                severity="error"
                sx={{ mt: 2 }}
                onClose={() => setError(null)}
              >
                {error}
              </Alert>
            )}

            {result && (
              <Box sx={{ mt: 2 }}>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1 }}>
                  <Chip
                    color="success"
                    label={`${result.created} fee record(s) created`}
                  />
                  <Chip
                    color={result.skipped ? "warning" : "default"}
                    label={`${result.skipped} skipped`}
                  />
                  <Chip
                    color={result.voucherError ? "error" : "info"}
                    label={`${result.vouchersIssued} voucher(s) issued`}
                  />
                </Box>
                {result.voucherError && (
                  <Alert severity="warning">
                    Fee records were saved, but challan generation stopped:{" "}
                    {result.voucherError}
                  </Alert>
                )}
                {skippedReasons.length > 0 && (
                  <Box sx={{ fontSize: 13, color: "var(--ink-soft)", mt: 1 }}>
                    Skipped:{" "}
                    {skippedReasons
                      .map(([reason, count]) => `${count} × ${reason}`)
                      .join(", ")}
                  </Box>
                )}
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        {result ? (
          <Button variant="contained" onClick={onClose}>
            Done
          </Button>
        ) : (
          <Button
            variant="contained"
            disabled={
              assign.isPending ||
              preview.isLoading ||
              preview.isError ||
              rows.length === 0 ||
              toIssue === 0 ||
              !dueDate
            }
            onClick={run}
          >
            {assign.isPending ? (
              <ButtonLoader label="Generating vouchers">Generating…</ButtonLoader>
            ) : (
              "Generate vouchers"
            )}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function FeeVouchersPage({
  embedded = false,
}: {
  /** Shown below the tabs of the admin finance page, which has its own title. */
  embedded?: boolean;
}) {
  const [batchId, setBatchId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [status, setStatus] = useState<"all" | FeeRecordStatus>("all");
  const [voucherStatus, setVoucherStatus] = useState<
    "all" | EffectiveVoucherStatus
  >("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuRow, setMenuRow] = useState<VoucherRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<StudentFeeRecord | null>(null);
  const [installmentsRecord, setInstallmentsRecord] =
    useState<StudentFeeRecord | null>(null);
  const [installmentVoucherRecord, setInstallmentVoucherRecord] =
    useState<StudentFeeRecord | null>(null);
  const [customRecord, setCustomRecord] = useState<StudentFeeRecord | null>(
    null,
  );
  const [reissueTarget, setReissueTarget] = useState<{
    id: string;
    voucherNo: string;
  } | null>(null);
  const [cancelRowTarget, setCancelRowTarget] = useState<{
    id: string;
    voucherNo: string;
  } | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [issueTarget, setIssueTarget] = useState<{
    recordId: string;
    installmentId?: string;
    title: string;
  } | null>(null);
  const [snack, setSnack] = useState<{
    msg: string;
    severity: AlertColor;
  } | null>(null);

  const batches = useBatchOptions();
  const semesters = useSemesterOptions();
  const sections = useSections(batchId || null);
  const activeSessionQuery = useActiveAcademicSession();
  const activeSession = activeSessionQuery.data ?? null;
  const sessionLoading = activeSessionQuery.isLoading;
  const sessionError = activeSessionQuery.isError;

  const listParams = {
    page,
    limit,
    ...(activeSession ? { academicSessionId: activeSession.id } : {}),
    ...(batchId ? { batchId } : {}),
    ...(semesterId ? { semesterId } : {}),
    ...(sectionId ? { sectionId } : {}),
    ...(status !== "all" ? { status } : {}),
    ...(search.trim().length >= 2 ? { search: search.trim() } : {}),
  };

  // Debounce the search box so we do not fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const list = useFeeRecords(listParams, !!activeSession);
  // loading = first load only (skeletons). refreshing = filter/page change
  // while old rows stay visible (dim + progress bar).
  const loading = sessionLoading || list.isLoading;
  const refreshing = list.isFetching && !list.isLoading;
  const cancelVoucher = useCancelVoucher();

  const rows = list.data?.data ?? [];
  const summary = list.data?.summary;
  const meta = list.data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;

  const notify = (msg: string, severity: AlertColor = "success") =>
    setSnack({ msg, severity });

  const resetPage = () => setPage(1);

  const voucherRows = rows.map(buildRow);
  const visibleRows = voucherRows.filter(
    (row) => voucherStatus === "all" || row.effective === voucherStatus,
  );

  const openMenu = (event: MouseEvent<HTMLElement>, row: VoucherRow) => {
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const openDetails = (record: StudentFeeRecord) => {
    setDetailId(record.id);
    setDetailRow(record);
  };

  const openIssueRow = (row: VoucherRow) => {
    setIssueTarget({
      recordId: row.record.id,
      installmentId: row.installment?.id,
      title: row.installment
        ? `Installment #${row.installment.sequence} (${studentName(row.record)})`
        : `Full fee (${studentName(row.record)})`,
    });
  };

  const cancelRowVoucher = async (target: {
    id: string;
    voucherNo: string;
  }) => {
    try {
      await cancelVoucher.mutateAsync(target.id);
      notify(`Voucher ${target.voucherNo} cancelled.`);
    } catch (e) {
      notify(apiErrorMessage(e), "error");
    }
  };

  const printRowVoucher = (row: VoucherRow) => {
    if (!row.voucher) return;
    openPrintDocument(
      () => vouchersApi.printHtml(row.voucher!.id),
      (msg) => notify(msg, "error"),
    );
  };

  const summaryCards = [
    {
      label: "Students in session",
      value: summary ? String(summary.totalStudents) : "—",
      sub: summary ? `Payable ${money(summary.totalPayable)}` : "",
    },
    {
      label: "Records with a voucher",
      value: summary ? String(summary.vouchersIssued) : "—",
      sub: "At least one voucher issued",
    },
    {
      label: "Missing vouchers",
      value: summary ? String(summary.vouchersNotIssued) : "—",
      sub: "Generate fills these in",
    },
    {
      label: "Pending payments",
      value: summary ? String(summary.pendingPayments) : "—",
      sub: summary ? `Outstanding ${money(summary.outstanding)}` : "",
    },
  ];

  return (
    <>
      <div className="topbar" style={embedded ? { marginTop: 20 } : undefined}>
        <div>
          {!embedded && <h1>Fee Vouchers</h1>}
          <div className="today">
            {sessionLoading
              ? "Loading the active academic session…"
              : activeSession
                ? `Active session: ${activeSession.name}. Assign fees, issue challans, track payments and reissue expired vouchers from one workspace.`
                : "No active academic session — activate one to assign fees and issue vouchers."}
          </div>
        </div>
        <div className="action-row">
          <Tooltip
            title={
              activeSession
                ? `Assign fees and issue missing vouchers for ${activeSession.name}`
                : "No active academic session"
            }
          >
            <span>
              <button
                type="button"
                className="btn btn--lg"
                disabled={!activeSession}
                onClick={() => setGenerateOpen(true)}
              >
                <ReceiptIcon />
                Generate vouchers
              </button>
            </span>
          </Tooltip>
        </div>
      </div>

      {!sessionLoading && sessionError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load the active academic session. Refresh the page to try
          again.
        </Alert>
      )}

      {!sessionLoading && !sessionError && !activeSession && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          There is no active academic session. Activate one in Academic Sessions
          before generating vouchers.
        </Alert>
      )}

      <div
        className="kpi-grid"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        }}
      >
        {loading
          ? summaryCards.map((card) => (
              <div className="kpi-card" key={card.label} aria-hidden="true">
                <div className="kpi-label">{card.label}</div>
                <Skeleton
                  width="38%"
                  height={24}
                  style={{ margin: "4px 0 8px" }}
                />
                <Skeleton width="62%" height={9} />
              </div>
            ))
          : summaryCards.map((card) => (
              <div className="kpi-card" key={card.label}>
                <div className="kpi-label">{card.label}</div>
                <div className="kpi-value">{card.value}</div>
                {card.sub && <div className="kpi-sub">{card.sub}</div>}
              </div>
            ))}
      </div>

      <div className="card vouchers-card">
        {refreshing && (
          <div
            className="card-progress"
            role="progressbar"
            aria-label="Updating"
          />
        )}
        <div className="card-head">
          {loading ? (
            <Skeleton width={150} height={12} />
          ) : (
            <span className="meta">
              {`Page ${currentPage} of ${totalPages} · ${meta?.total ?? 0} record(s)`}
            </span>
          )}
          {refreshing && <span className="meta">Updating…</span>}
        </div>

        <div className="card-body">
          <div
            className="toolbar-grid"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            }}
          >
            <label className="field-label">
              Search
              <input
                className="field-control"
                type="search"
                placeholder="Name or reg number"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </label>

            <label className="field-label">
              Batch
              <select
                className="field-control"
                value={batchId}
                onChange={(e) => {
                  setBatchId(e.target.value);
                  setSectionId("");
                  resetPage();
                }}
                disabled={batches.isLoading}
              >
                <option value="">All batches</option>
                {(batches.data ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Semester
              <select
                className="field-control"
                value={semesterId}
                onChange={(e) => {
                  setSemesterId(e.target.value);
                  resetPage();
                }}
                disabled={semesters.isLoading}
              >
                <option value="">All semesters</option>
                {(semesters.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    Semester {s.number}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Section
              <select
                className="field-control"
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  resetPage();
                }}
                disabled={!batchId || sections.isLoading}
              >
                <option value="">All sections</option>
                {(sections.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Payment status
              <select
                className="field-control"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as "all" | FeeRecordStatus);
                  resetPage();
                }}
              >
                {STATUS_FILTERS.map((sf) => (
                  <option key={sf.value} value={sf.value}>
                    {sf.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Voucher status
              <select
                className="field-control"
                value={voucherStatus}
                onChange={(e) => {
                  setVoucherStatus(
                    e.target.value as "all" | EffectiveVoucherStatus,
                  );
                  resetPage();
                }}
              >
                {VOUCHER_FILTERS.map((vf) => (
                  <option key={vf.value} value={vf.value}>
                    {vf.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label narrow">
              Limit
              <select
                className="field-control"
                value={String(limit)}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  resetPage();
                }}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </label>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--line)" }} />

        {loading && !sessionError && (
          <div className="card-body">
            <TableSkeleton
              headers={[
                "Student",
                "Batch",
                "Section",
                "Semester",
                "Installment",
                "Amount",
                "Due date",
                "Voucher",
                "Voucher status",
                "Payment",
                "",
              ]}
              rows={Math.min(limit, 8)}
              rightAligned={[5]}
              label="Loading fee vouchers…"
            />
          </div>
        )}
        {list.isError && (
          <div className="empty-state">
            <div className="empty-state__title">
              Could not load fee vouchers
            </div>
            <div className="empty-state__text">
              Check the filters and try again.
            </div>
            <button
              type="button"
              className="btn secondary sm"
              onClick={() => void list.refetch()}
            >
              Retry
            </button>
          </div>
        )}

        {!loading &&
          !sessionError &&
          !list.isError &&
          voucherRows.length === 0 && (
            <div className="empty-state">
              <div className="empty-state__title">
                {activeSession ? "No vouchers to show" : "No active session"}
              </div>
              <div className="empty-state__text">
                {activeSession
                  ? "No fee assignments match here yet. Use Generate vouchers to assign fees and issue challans."
                  : "Activate an academic session to see fee vouchers."}
              </div>
            </div>
          )}

        {!loading &&
          !sessionError &&
          !list.isError &&
          voucherRows.length > 0 && (
            <div
              className={`card-body vouchers-body${refreshing ? " is-refreshing" : ""}`}
            >
              <div className="table-scroll">
                <table className="table vouchers-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th className="col-hide-sm">Batch</th>
                      <th className="col-hide-sm">Section</th>
                      <th>Semester</th>
                      <th>Installment</th>
                      <th style={{ textAlign: "right" }}>Amount</th>
                      <th>Due date</th>
                      <th>Voucher</th>
                      <th>Voucher status</th>
                      <th>Payment</th>
                      <th style={{ width: 48 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const record = row.record;
                      const voucherInfo =
                        VOUCHER_STATUS[row.effective] ??
                        VOUCHER_STATUS.NOT_ISSUED;
                      const payment =
                        (row.installment
                          ? PAYMENT_STATUS[row.installment.status]
                          : undefined) ??
                        PAYMENT_STATUS[record.status] ??
                        PAYMENT_STATUS.PENDING;

                      return (
                        <tr key={row.key}>
                          <td>
                            <div className="subj-title">
                              {studentName(record)}
                            </div>
                            <div className="subj-sub">
                              {record.student?.stdRegNumber ?? "—"}
                            </div>
                          </td>
                          <td className="col-hide-sm">{batchName(record)}</td>
                          <td className="col-hide-sm">
                            {record.studentAcademicRecord?.section?.name ?? "—"}
                          </td>
                          <td>
                            {record.studentAcademicRecord?.semester?.number !=
                            null
                              ? `Sem ${record.studentAcademicRecord.semester.number}`
                              : "—"}
                          </td>
                          <td>
                            {row.installment
                              ? `#${row.installment.sequence}${
                                  record.installments?.length
                                    ? ` of ${record.installments.length}`
                                    : ""
                                }`
                              : "Full"}
                          </td>
                          <td className="num">
                            <b>{money(rowAmount(row))}</b>
                          </td>
                          <td>{d10(rowDueDate(row))}</td>
                          <td>
                            {row.voucher?.voucherNo ? (
                              <span className="code">
                                {row.voucher.voucherNo}
                              </span>
                            ) : (
                              <span className="subj-sub">—</span>
                            )}
                          </td>
                          <td>
                            <StatusBadge
                              label={voucherInfo.label}
                              tone={CHIP_TONE[voucherInfo.color]}
                            />
                          </td>
                          <td>
                            <StatusBadge
                              label={payment.label}
                              tone={CHIP_TONE[payment.color]}
                            />
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <IconButton
                              size="small"
                              aria-label="Voucher actions"
                              sx={{ color: "var(--ink-soft)" }}
                              onClick={(e) => openMenu(e, row)}
                            >
                              <MoreIcon fontSize="small" />
                            </IconButton>
                          </td>
                        </tr>
                      );
                    })}
                    {visibleRows.length === 0 && (
                      <tr>
                        <td colSpan={11} className="empty-note empty-cell">
                          No vouchers match the selected status on this page.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        <div
          className="card-body"
          style={{ borderTop: "1px solid var(--line)" }}
        >
          <div className="pager-row">
            <button
              type="button"
              className="btn secondary"
              disabled={currentPage <= 1 || list.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="meta">
              {loading ? "…" : `Page ${currentPage} of ${totalPages}`}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={currentPage >= totalPages || list.isFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={closeMenu}>
        <MenuItem
          onClick={() => {
            if (menuRow) openDetails(menuRow.record);
            closeMenu();
          }}
        >
          View fee details
        </MenuItem>
        {menuRow && canIssueRow(menuRow) && (
          <MenuItem
            onClick={() => {
              const row = menuRow;
              closeMenu();
              openIssueRow(row);
            }}
          >
            Issue voucher
          </MenuItem>
        )}
        {menuRow && canCustomise(menuRow.record) && (
          <MenuItem
            onClick={() => {
              const record = menuRow.record;
              closeMenu();
              setCustomRecord(record);
            }}
          >
            Challan for another amount…
          </MenuItem>
        )}
        {menuRow?.effective === "ISSUED" && (
          <MenuItem
            onClick={() => {
              const row = menuRow;
              closeMenu();
              printRowVoucher(row);
            }}
          >
            Print voucher
          </MenuItem>
        )}
        {menuRow?.effective === "ISSUED" && menuRow.voucher && (
          <MenuItem
            onClick={() => {
              const row = menuRow;
              closeMenu();
              setCancelRowTarget({
                id: row.voucher!.id,
                voucherNo: row.voucher!.voucherNo,
              });
            }}
          >
            Revoke voucher
          </MenuItem>
        )}
        {menuRow?.effective === "EXPIRED" && menuRow.voucher && (
          <MenuItem
            onClick={() => {
              const row = menuRow;
              closeMenu();
              setReissueTarget({
                id: row.voucher!.id,
                voucherNo: row.voucher!.voucherNo,
              });
            }}
          >
            Reissue expired voucher
          </MenuItem>
        )}
        {menuRow && (menuRow.record.installments?.length ?? 0) > 1 && (
          <MenuItem
            onClick={() => {
              const record = menuRow.record;
              closeMenu();
              setInstallmentVoucherRecord(record);
            }}
          >
            Installment vouchers…
          </MenuItem>
        )}
        {menuRow &&
          menuRow.record.status !== "CANCELLED" &&
          (menuRow.record.vouchers ?? []).length === 0 &&
          (menuRow.record.installments?.length ?? 0) > 0 &&
          (menuRow.record.installments?.length ?? 0) < 3 && (
            <MenuItem
              onClick={() => {
                const record = menuRow.record;
                closeMenu();
                setInstallmentsRecord(record);
              }}
            >
              Manage installments
            </MenuItem>
          )}
      </Menu>

      {detailId && detailRow && (
        <RecordDetailsDialog
          recordId={detailId}
          summaryRow={detailRow}
          onClose={() => {
            setDetailId(null);
            setDetailRow(null);
          }}
          notify={notify}
        />
      )}

      {installmentsRecord && (
        <ManageInstallmentsDialog
          record={installmentsRecord}
          onClose={() => setInstallmentsRecord(null)}
          notify={notify}
        />
      )}

      {customRecord && (
        <CustomChallanDialog
          record={customRecord}
          studentName={studentName(customRecord)}
          onClose={() => setCustomRecord(null)}
          onIssued={(message) => {
            setCustomRecord(null);
            notify(message);
          }}
        />
      )}

      {installmentVoucherRecord && (
        <InstallmentVouchersDialog
          record={installmentVoucherRecord}
          onClose={() => setInstallmentVoucherRecord(null)}
          notify={notify}
        />
      )}

      {issueTarget && (
        <IssueVoucherDialog
          recordId={issueTarget.recordId}
          installmentId={issueTarget.installmentId}
          title={issueTarget.title}
          onClose={() => setIssueTarget(null)}
          notify={notify}
        />
      )}

      {reissueTarget && (
        <ReissueVoucherDialog
          voucher={reissueTarget}
          onClose={() => setReissueTarget(null)}
          notify={notify}
        />
      )}

      {generateOpen && activeSession && (
        <GenerateVouchersDialog
          session={activeSession}
          onClose={() => setGenerateOpen(false)}
          notify={notify}
        />
      )}

      <ConfirmationDialog
        open={!!cancelRowTarget}
        title="Revoke voucher"
        message={
          cancelRowTarget
            ? `Cancel voucher ${cancelRowTarget.voucherNo}? It can no longer be paid, and the record is kept for audit.`
            : ""
        }
        confirmLabel="Revoke voucher"
        onCancel={() => setCancelRowTarget(null)}
        onConfirm={() => {
          const target = cancelRowTarget;
          setCancelRowTarget(null);
          if (target) void cancelRowVoucher(target);
        }}
      />

      <Snackbar
        open={!!snack}
        autoHideDuration={4500}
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
