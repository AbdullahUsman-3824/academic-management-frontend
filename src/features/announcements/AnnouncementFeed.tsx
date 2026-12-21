import { useState } from "react";
import { Link } from "react-router-dom";
import { CardSkeleton } from "../../components/loading";
import type { Announcement } from "../../api/announcements";
import { formatInstitutionDate } from "../../shared/institution/InstitutionSettingsProvider";
import { useAnnouncementFeed } from "./useAnnouncements";

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="card-body" role="alert">
      <p style={{ marginTop: 0 }}>Could not load announcements.</p>
      <button type="button" className="btn secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function PublishedOn({ item }: { item: Announcement }) {
  return <span className="subj-sub">{formatInstitutionDate(item.createdAt)}</span>;
}

/** Every announcement addressed to the signed-in user's role, newest first. */
export function AnnouncementFeed() {
  const [page, setPage] = useState(1);
  const feed = useAnnouncementFeed({ page, limit: 10 });
  const items = feed.data?.data ?? [];
  const meta = feed.data?.meta;

  if (feed.isLoading) return <CardSkeleton label="Loading announcements" count={3} columns={1} />;
  if (feed.isError) {
    return (
      <div className="card">
        <LoadError onRetry={() => void feed.refetch()} />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="card">
        <div className="card-body">No announcements yet.</div>
      </div>
    );
  }

  return (
    <>
      {items.map((item) => (
        <article key={item.id} className="card">
          <div className="card-head">
            <h2 style={{ overflowWrap: "anywhere" }}>{item.title}</h2>
            <PublishedOn item={item} />
          </div>
          <div
            className="card-body"
            style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.6 }}
          >
            {item.body}
          </div>
        </article>
      ))}
      {meta && meta.totalPages > 1 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginTop: 20,
          }}
        >
          <button
            type="button"
            className="btn secondary"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span className="subj-sub">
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
      )}
    </>
  );
}

/** Dashboard card with the three newest announcements. */
export function LatestAnnouncements() {
  const feed = useAnnouncementFeed({ limit: 3 });
  const items = feed.data?.data ?? [];

  if (feed.isLoading) return <CardSkeleton label="Loading announcements" count={1} columns={1} />;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Announcements</h2>
        <Link to="/announcements" className="subj-sub">
          View all
        </Link>
      </div>
      {feed.isError ? (
        <LoadError onRetry={() => void feed.refetch()} />
      ) : (
        <div className="card-body" style={{ display: "grid", gap: 14 }}>
          {items.length === 0 && "No announcements yet."}
          {items.map((item) => (
            <div key={item.id} style={{ minWidth: 0 }}>
              <div className="subj-title" style={{ overflowWrap: "anywhere" }}>
                {item.title}
              </div>
              <PublishedOn item={item} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
