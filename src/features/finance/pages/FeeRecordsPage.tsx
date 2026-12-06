import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useBatchOptions, useFeeRecords } from "../hooks/useFinanceQueries";
import type { FeeRecordStatus, StudentFeeRecord } from "../../../api/finance";

const money = (v: string | number) =>
  Number(v).toLocaleString("en-PK", { minimumFractionDigits: 2 });

const STATUS_COLOR: Record<string, "default" | "success" | "warning" | "error"> =
  {
    PENDING: "warning",
    PARTIAL: "default",
    PAID: "success",
    OVERDUE: "error",
    CANCELLED: "default",
  };

const STATUS_FILTERS: Array<{ value: "all" | FeeRecordStatus; label: string }> =
  [
    { value: "all", label: "All statuses" },
    { value: "PENDING", label: "Pending" },
    { value: "PARTIAL", label: "Partial" },
    { value: "PAID", label: "Paid" },
    { value: "OVERDUE", label: "Overdue" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

export default function FeeRecordsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | FeeRecordStatus>(
    "all",
  );
  const [batchFilter, setBatchFilter] = useState("");
  const [dueFrom, setDueFrom] = useState("");
  const [dueTo, setDueTo] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selected, setSelected] = useState<StudentFeeRecord | null>(null);

  const listParams = {
    page,
    limit,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(batchFilter ? { batchId: batchFilter } : {}),
    ...(dueFrom ? { dueFrom } : {}),
    ...(dueTo ? { dueTo } : {}),
  };

  const { data: listData, isLoading: listLoading } = useFeeRecords(listParams);
  const { data: batches, isLoading: batchesLoading } = useBatchOptions();

  const records = listData?.data ?? [];
  const meta = listData?.meta;
  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;
  const listMetaText = `Page ${currentPage} of ${totalPages} · ${total} result${
    total === 1 ? "" : "s"
  }`;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Records</h1>
          <div className="today">
            Per-student fixed fee (snapshot) with installment breakdown.
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="meta">
            {listLoading ? "Loading…" : listMetaText}
          </span>
        </div>

        {/* Filters — same layout as Student Management */}
        <div className="card-body">
          <div className="toolbar-grid four-col">
            <label className="field-label">
              Search
              <input
                className="field-control"
                type="search"
                placeholder="Name or reg number"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className="field-label">
              Status
              <select
                className="field-control"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | FeeRecordStatus);
                  setPage(1);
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
              Batch
              <select
                className="field-control"
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setPage(1);
                }}
                disabled={batchesLoading}
              >
                <option value="">All batches</option>
                {(batches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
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
                  setPage(1);
                }}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </label>

            <label className="field-label">
              Due from
              <input
                className="field-control"
                type="date"
                value={dueFrom}
                onChange={(e) => {
                  setDueFrom(e.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className="field-label">
              Due till
              <input
                className="field-control"
                type="date"
                value={dueTo}
                onChange={(e) => {
                  setDueTo(e.target.value);
                  setPage(1);
                }}
              />
            </label>

            {(dueFrom || dueTo) && (
              <label className="field-label narrow">
                &nbsp;
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    setDueFrom("");
                    setDueTo("");
                    setPage(1);
                  }}
                >
                  Clear dates
                </button>
              </label>
            )}
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--line)" }} />

        {listLoading && <div className="empty-note">Loading fee records…</div>}

        {!listLoading && records.length > 0 && (
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Reg #</th>
                    <th>Net (PKR)</th>
                    <th>Discount</th>
                    <th>Paid</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td>
                        {(r.student?.firstName ?? "") +
                          " " +
                          (r.student?.lastName ?? "")}
                      </td>
                      <td>{r.student?.stdRegNumber ?? "—"}</td>
                      <td>{money(r.netAmount)}</td>
                      <td>{money(r.discountAmount)}</td>
                      <td>{money(r.paidAmount)}</td>
                      <td>{r.dueDate?.slice(0, 10)}</td>
                      <td>
                        <Chip
                          size="small"
                          label={r.status}
                          color={STATUS_COLOR[r.status] ?? "default"}
                        />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <Button size="small" onClick={() => setSelected(r)}>
                          Installments
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!listLoading && records.length === 0 && (
          <div className="empty-note">
            No fee records match — assign an active fee plan to a batch first,
            or relax the filters above.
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
              disabled={currentPage <= 1 || listLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="meta">{listLoading ? "…" : listMetaText}</span>
            <button
              type="button"
              className="btn secondary"
              disabled={currentPage >= totalPages || listLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Installments — {selected?.student?.stdRegNumber ?? ""}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ mb: 1, fontSize: 14 }}>
            Net payable: <b>PKR {money(selected?.netAmount ?? 0)}</b>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Due</TableCell>
                  <TableCell>Paid</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(selected?.installments ?? []).map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.sequence}</TableCell>
                    <TableCell>{money(i.amount)}</TableCell>
                    <TableCell>{i.dueDate?.slice(0, 10)}</TableCell>
                    <TableCell>{money(i.paidAmount)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={i.status}
                        color={STATUS_COLOR[i.status] ?? "default"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
