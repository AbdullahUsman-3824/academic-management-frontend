import { AnnouncementFeed } from "../../announcements/AnnouncementFeed";

function AnnouncementsPage() {
  return (
    <>
      <div className="topbar">
        <div>
          <h1>Announcements</h1>
          <div className="today">Notices from the college administration.</div>
        </div>
      </div>
      <AnnouncementFeed />
    </>
  );
}

export default AnnouncementsPage;
