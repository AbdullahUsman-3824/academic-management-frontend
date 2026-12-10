import { formatInstitutionCurrency, formatInstitutionDate } from "../../../shared/institution/InstitutionSettingsProvider";
import { useState } from "react";
import { useStudentVoucher, useStudentVouchers } from "../hooks/useStudentQueries";
import { myVoucherPrintUrl } from "../api/student.api";
import type { StudentVoucherListItem } from "../types/student.types";
import { Skeleton, TableSkeleton } from "../../../components/loading";

const money = (v: string | number | null | undefined) => formatInstitutionCurrency(v);
const d10 = (v?: string | null) => formatInstitutionDate(v);

const STATUS_META: Record<
  StudentVoucherListItem["status"],
  { label: string; cls: string }
> = {
  ISSUED: { label: "Valid", cls: "ok" },
  PAID: { label: "Paid", cls: "ok" },
  EXPIRED: { label: "Expired", cls: "overdue" },
  REISSUED: { label: "Reissued", cls: "pending" },
  CANCELLED: { label: "Cancelled", cls: "" },
};

const typeLabel = (v: StudentVoucherListItem) =>
  v.type === "INSTALLMENT"
    ? `Installment${v.installmentSequence != null ? ` #${v.installmentSequence}` : ""}`
    : "Full fee";

const openPrint = (id: string) =>
  window.open(myVoucherPrintUrl(id), "_blank", "noopener");

function VoucherDetails({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  const { data, isLoading, isError } = useStudentVoucher(id);

  if (isLoading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 8 }} aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} width={index % 2 ? "64%" : "78%"} height={11} />
        ))}
      </div>
    );
  }
  if (isError || !data) return <div className="today">Could not load this voucher.</div>;

  return (
    <>
      <table className="table">
        <tbody>
          <tr><td>Voucher number</td><td>{data.voucherNo}</td></tr>
          <tr><td>Type</td><td>{typeLabel(data)}</td></tr>
          <tr><td>Session</td><td>{data.sessionName ?? "—"}</td></tr>
          <tr><td>Semester</td><td>{data.semesterNumber ?? "—"}</td></tr>
          <tr><td>Amount due</td><td className="amount">{money(data.amountDue)}</td></tr>
          {Number(data.fineAmount) > 0 && (
            <tr><td>Fine</td><td className="amount">{money(data.fineAmount)}</td></tr>
          )}
          <tr><td><strong>Total</strong></td><td className="amount"><strong>{money(data.totalAmount)}</strong></td></tr>
          <tr><td>Due date</td><td>{d10(data.dueDate)}</td></tr>
          <tr><td>Status</td><td>{STATUS_META[data.status]?.label ?? data.status}{data.payable ? " · payable" : ""}</td></tr>
          <tr><td>Generated on</td><td>{d10(data.generatedAt)}</td></tr>
          {data.reissuedFrom && (
            <tr>
              <td>Reissued from</td>
              <td>
                <button type="button" className="btn secondary" onClick={() => onSelect(data.reissuedFrom!.id)}>
                  {data.reissuedFrom.voucherNo}
                </button>
              </td>
            </tr>
          )}
          {data.reissuedTo.length > 0 && (
            <tr>
              <td>Reissued as</td>
              <td>
                {data.reissuedTo.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="btn secondary"
                    style={{ marginRight: 6 }}
                    onClick={() => onSelect(r.id)}
                  >
                    {r.voucherNo}
                  </button>
                ))}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div style={{ marginTop: 12 }}>
        {data.payable ? (
          <button type="button" className="btn" onClick={() => openPrint(data.id)}>
            Download challan
          </button>
        ) : (
          <span className="today">
            This challan cannot be downloaded because it is no longer active.
          </span>
        )}
      </div>
    </>
  );
}

function MyVouchersPage() {
  const { data, isLoading, isError } = useStudentVouchers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = data ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Fee Vouchers</h1>
          <div className="today">
            Every challan issued to you, including expired and reissued ones.
            Only a voucher marked Valid can be paid or downloaded.
          </div>
        </div>
      </div>

      {selectedId && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-body">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h3 style={{ margin: 0 }}>Voucher details</h3>
              <button type="button" className="btn secondary" onClick={() => setSelectedId(null)}>
                Close
              </button>
            </div>
            <VoucherDetails id={selectedId} onSelect={setSelectedId} />
          </div>
        </div>
      )}

      {isLoading && (
        <div className="card">
          <TableSkeleton
            label="Loading vouchers"
            headers={["Voucher No", "Type", "Amount Due", "Fine", "Total", "Due Date", "Status", "Generated", "Actions"]}
            rightAligned={[2, 3, 4]}
            rows={5}
          />
        </div>
      )}
      {isError && (
        <div className="card"><div className="card-body">Could not load your vouchers.</div></div>
      )}
      {!isLoading && !isError && rows.length === 0 && (
        <div className="card">
          <div className="card-body">
            No challan has been issued to you yet. Please contact the Finance
            office if a payment is due.
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Voucher No</th>
                    <th>Type</th>
                    <th style={{ textAlign: "right" }}>Amount Due</th>
                    <th style={{ textAlign: "right" }}>Fine</th>
                    <th style={{ textAlign: "right" }}>Total</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Generated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((v) => {
                    const meta = STATUS_META[v.status] ?? { label: v.status, cls: "" };
                    return (
                      <tr key={v.id}>
                        <td>{v.voucherNo}</td>
                        <td>{typeLabel(v)}</td>
                        <td className="amount">{money(v.amountDue)}</td>
                        <td className="amount">{money(v.fineAmount)}</td>
                        <td className="amount">{money(v.totalAmount)}</td>
                        <td>{d10(v.dueDate)}</td>
                        <td>
                          <span className={`status ${meta.cls}`}>
                            {meta.label}
                            {v.payable ? " · payable" : ""}
                          </span>
                        </td>
                        <td>{d10(v.generatedAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn secondary"
                            style={{ marginRight: 6 }}
                            onClick={() => setSelectedId(v.id)}
                          >
                            Details
                          </button>
                          {v.payable && (
                            <button type="button" className="btn secondary" onClick={() => openPrint(v.id)}>
                              Download
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default MyVouchersPage;
