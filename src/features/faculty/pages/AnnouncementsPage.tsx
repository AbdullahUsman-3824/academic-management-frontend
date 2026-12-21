import PageHeader from '../components/PageHeader'
import { AnnouncementFeed } from '../../announcements/AnnouncementFeed'

function AnnouncementsPage() {
  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle="Notices and faculty instructions from the college administration."
      />
      <AnnouncementFeed />
    </>
  )
}

export default AnnouncementsPage
