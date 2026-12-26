import { Link } from 'react-router-dom'
import MenuBookRounded from '@mui/icons-material/MenuBookRounded'
import SchoolRounded from '@mui/icons-material/SchoolRounded'
import GroupsRounded from '@mui/icons-material/GroupsRounded'
import AssignmentRounded from '@mui/icons-material/AssignmentRounded'
import PersonRounded from '@mui/icons-material/PersonRounded'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import PageHeader from '../components/PageHeader'
import { LatestAnnouncements } from '../../announcements/AnnouncementFeed'
import { useFacultyProfile, useAllFacultyAssessments } from '../hooks/useFacultyQueries'
import { TableSkeleton } from '../../../components/loading'
import { formatInstitutionDate } from '../../../shared/institution/InstitutionSettingsProvider'

function DashboardPage() {
  const profileQuery = useFacultyProfile()
  const { allocations, rows, isLoading, isError, refetch } = useAllFacultyAssessments()

  const faculty = profileQuery.data
  const totalCredits = allocations.reduce(
    (total, allocation) => total + (allocation.course.creditHours || 0),
    0,
  )
  const draftAssessments = rows
    .filter((row) => row.assessment.status === 'draft')
    .sort((a, b) => {
      const dateA = a.assessment.assessmentDate ?? ''
      const dateB = b.assessment.assessmentDate ?? ''
      return dateB.localeCompare(dateA)
    })
    .slice(0, 4)

  const firstName = faculty?.firstName || ''
  const subtitle = faculty
    ? [faculty.designation, faculty.user.username].filter(Boolean).join(' · ')
    : 'Faculty portal'

  return (
    <>
      <PageHeader
        title={`Welcome back${firstName ? `, ${firstName}` : ''}`}
        subtitle={subtitle}
        actions={
          <>
            <Link className="btn secondary" to="/courses">
              <MenuBookRounded />
              My courses
            </Link>
            <Link className="btn" to="/assessments">
              <AssignmentRounded />
              Assessments
            </Link>
          </>
        }
      />

      {profileQuery.isError && (
        <div className="notice error" role="alert" style={{ marginBottom: 20 }}>
          Could not load your profile.{' '}
          <button
            type="button"
            className="btn small secondary"
            onClick={() => void profileQuery.refetch()}
          >
            Try again
          </button>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi">
          <div className="kpi__icon"><MenuBookRounded /></div>
          <div>
            <div className="kpi__value">{allocations.length}</div>
            <div className="kpi__label">Courses</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><SchoolRounded /></div>
          <div>
            <div className="kpi__value">{totalCredits}</div>
            <div className="kpi__label">Credit hours</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><GroupsRounded /></div>
          <div>
            <div className="kpi__value">{allocations.length}</div>
            <div className="kpi__label">Sections teaching</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><AssignmentRounded /></div>
          <div>
            <div className="kpi__value">{rows.length}</div>
            <div className="kpi__label">Assessments</div>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <Link className="quick-action" to="/assessments">
          <EditNoteRounded />
          Enter marks
          <span className="quick-action__meta">
            {draftAssessments.length > 0
              ? `${draftAssessments.length} awaiting marks`
              : 'No assessments pending'}
          </span>
        </Link>
        <Link className="quick-action" to="/profile">
          <PersonRounded />
          My profile
        </Link>
      </div>

      <LatestAnnouncements />

      <div className="card">
        <div className="card-head">
          <h2>My courses</h2>
          <Link className="btn small secondary" to="/courses">
            View all
            <ChevronRightRounded />
          </Link>
        </div>

        {isLoading ? (
          <TableSkeleton
            label="Loading your courses"
            headers={["Course", "Section", "Credits", "Actions"]}
            rows={4}
          />
        ) : isError ? (
          <div className="empty-state">
            <p>Could not load your dashboard.</p>
            <button type="button" className="btn secondary" onClick={refetch}>
              Try again
            </button>
          </div>
        ) : allocations.length === 0 ? (
          <div className="empty-state">
            <MenuBookRounded />
            <p>No courses assigned for this session. Contact the admin if this is unexpected.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th className="col-hide-sm">Section</th>
                  <th>Credits</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allocations.slice(0, 4).map((allocation) => (
                  <tr key={allocation.id}>
                    <td>
                      <Link className="subj-title" to={`/courses/${allocation.id}`}>
                        {allocation.course.code} — {allocation.course.name}
                      </Link>
                      <div className="subj-sub col-show-sm">
                        {allocation.section.name} · Sem {allocation.semesterNumber}
                      </div>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">
                        {allocation.section.name} · {allocation.section.batch.name}
                      </span>
                    </td>
                    <td>
                      <span className="credit-pill">{allocation.course.creditHours} cr</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link
                          className="btn small secondary"
                          to={`/assessments?allocation=${allocation.id}`}
                        >
                          <AssignmentRounded />
                          Assessments
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Assessments awaiting marks</h2>
          <Link className="btn small secondary" to="/assessments">
            View all
            <ChevronRightRounded />
          </Link>
        </div>

        {isLoading ? (
          <TableSkeleton
            label="Loading assessments"
            headers={["Assessment", "Course", "Date", "Entered", "Actions"]}
            rows={4}
          />
        ) : draftAssessments.length === 0 ? (
          <div className="empty-state">
            <AssignmentRounded />
            <p>Nothing to grade right now.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th className="col-hide-sm">Course</th>
                  <th className="col-hide-sm">Date</th>
                  <th>Entered</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {draftAssessments.map(({ assessment, allocation }) => (
                  <tr key={assessment.id}>
                    <td>
                      <div className="subj-title">{assessment.title}</div>
                      <div className="subj-sub col-show-sm">
                        {allocation.course.code} · {allocation.section.name}
                      </div>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">
                        {allocation.course.code} · {allocation.section.name}
                      </span>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">
                        {assessment.assessmentDate
                          ? formatInstitutionDate(assessment.assessmentDate)
                          : 'Not set'}
                      </span>
                    </td>
                    <td>{assessment._count?.studentMarks ?? 0} students</td>
                    <td>
                      <div className="row-actions">
                        <Link
                          className="btn small"
                          to={`/assessments/${assessment.id}/marks`}
                        >
                          <EditNoteRounded />
                          Enter marks
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default DashboardPage
