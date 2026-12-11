import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import MenuBookRounded from '@mui/icons-material/MenuBookRounded'
import GroupsRounded from '@mui/icons-material/GroupsRounded'
import SchoolRounded from '@mui/icons-material/SchoolRounded'
import CalendarMonthRounded from '@mui/icons-material/CalendarMonthRounded'
import AddRounded from '@mui/icons-material/AddRounded'
import PageHeader from '../components/PageHeader'
import { PageLoader, TableSkeleton } from '../../../components/loading'
import AssessmentList from '../components/AssessmentList'
import CreateAssessmentDialog from '../components/CreateAssessmentDialog'
import ConfirmationDialog from '../../../components/modals/ConfirmationDialog'
import {
  useAllocationAssessments,
  useAllocationDetails,
  useAllocationStudents,
  useDeleteAssessment,
} from '../hooks/useFacultyQueries'
import type { Assessment } from '../api/faculty'

type Tab = 'overview' | 'students' | 'assessments'

export default function CourseDetailPage() {
  const { allocationId } = useParams<{ allocationId: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as Tab) || 'overview'
  const [searchStudent, setSearchStudent] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Assessment | null>(null)
  const [feedback, setFeedback] = useState<{ severity: 'success' | 'error'; message: string } | null>(
    null,
  )

  const { data: allocation, isLoading: loadingAllocation } = useAllocationDetails(allocationId || null)
  const { data: students, isLoading: loadingStudents } = useAllocationStudents(allocationId || null)
  const { data: assessments, isLoading: loadingAssessments } = useAllocationAssessments(
    allocationId || null,
  )
  const deleteMutation = useDeleteAssessment()

  const roster = useMemo(() => students ?? [], [students])

  const filteredStudents = useMemo(() => {
    const query = searchStudent.trim().toLowerCase()
    if (!query) return roster
    return roster.filter((item) => {
      const fullName =
        `${item.student.firstName || ''} ${item.student.middleName || ''} ${item.student.lastName || ''}`
          .trim()
          .toLowerCase()
      return (
        fullName.includes(query) ||
        item.student.stdRegNumber.toLowerCase().includes(query) ||
        (item.student.email?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [roster, searchStudent])

  const assessmentRows = useMemo(
    () =>
      (assessments ?? []).map((assessment) => ({
        assessment,
        allocation: allocation!,
      })),
    [assessments, allocation],
  )

  if (loadingAllocation) {
    return (
      <PageLoader label="Loading course details…" />
    )
  }

  if (!allocation) {
    return (
      <div className="card">
        <div className="empty-state">
          <p>Course not found or you no longer teach it.</p>
          <Link className="btn secondary" to="/courses">
            Back to My Courses
          </Link>
        </div>
      </div>
    )
  }

  const course = allocation.course
  const section = allocation.section
  const setTab = (next: Tab) => {
    if (next === 'overview') {
      setSearchParams({})
    } else {
      setSearchParams({ tab: next })
    }
  }
  const confirmDelete = async () => {
    if (!pendingDelete) return
    try {
      await deleteMutation.mutateAsync(pendingDelete.id)
      setFeedback({ severity: 'success', message: 'Assessment deleted.' })
    } catch {
      setFeedback({ severity: 'error', message: 'Could not delete the assessment.' })
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: 'My Courses', to: '/courses' },
          { label: `${course.code} · ${section.name}` },
        ]}
        title={course.name}
        subtitle={`${course.code} · Section ${section.name} · Batch ${section.batch.name}`}
        actions={
          <>
            <Link className="btn secondary" to={`/assessments?allocation=${allocation.id}`}>
              All assessments
            </Link>
            <button type="button" className="btn" onClick={() => setCreateOpen(true)}>
              <AddRounded />
              New assessment
            </button>
          </>
        }
      />

      <div className="kpi-grid">
        <div className="kpi">
          <div className="kpi__icon"><MenuBookRounded /></div>
          <div>
            <div className="kpi__value">{course.creditHours}</div>
            <div className="kpi__label">Credit hours</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><GroupsRounded /></div>
          <div>
            <div className="kpi__value">{allocation.studentCount}</div>
            <div className="kpi__label">Students enrolled</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><SchoolRounded /></div>
          <div>
            <div className="kpi__value">Sem {allocation.semesterNumber}</div>
            <div className="kpi__label">Semester</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><CalendarMonthRounded /></div>
          <div>
            <div className="kpi__value" style={{ fontSize: 15 }}>
              {allocation.academicSession.name}
            </div>
            <div className="kpi__label">Academic session</div>
          </div>
        </div>
      </div>

      <div className="results-tabs flex">
        <button
          type="button"
          className={`tab-btn${tab === 'overview' ? ' active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
        <button
          type="button"
          className={`tab-btn${tab === 'students' ? ' active' : ''}`}
          onClick={() => setTab('students')}
        >
          Students ({roster.length})
        </button>
        <button
          type="button"
          className={`tab-btn${tab === 'assessments' ? ' active' : ''}`}
          onClick={() => setTab('assessments')}
        >
          Assessments ({assessments?.length ?? 0})
        </button>
      </div>

      {tab === 'overview' && (
        <div className="card">
          <div className="card-head">
            <h2>Course details</h2>
          </div>
          <div className="detail-list">
            <div className="detail-item">
              <div className="detail-item__label">Course code</div>
              <div className="detail-item__value">{course.code}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item__label">Course name</div>
              <div className="detail-item__value">{course.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item__label">Section</div>
              <div className="detail-item__value">{section.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item__label">Batch</div>
              <div className="detail-item__value">{section.batch.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item__label">Semester</div>
              <div className="detail-item__value">Semester {allocation.semesterNumber}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item__label">Academic session</div>
              <div className="detail-item__value">{allocation.academicSession.name}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="card">
          <div className="card-toolbar">
            <input
              type="search"
              className="search-input"
              placeholder="Search by name, reg no, or email…"
              value={searchStudent}
              onChange={(event) => setSearchStudent(event.target.value)}
            />
            <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
              {filteredStudents.length} of {roster.length} students
            </span>
          </div>
          {loadingStudents ? (
            <TableSkeleton
              label="Loading roster"
              headers={["Reg no", "Name", "Email", "Phone", "Status"]}
              rows={6}
            />
          ) : filteredStudents.length === 0 ? (
            <div className="empty-state">
              <GroupsRounded />
              <p>
                {searchStudent
                  ? 'No students match your search.'
                  : 'No students are enrolled in this course yet.'}
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Reg no</th>
                    <th>Name</th>
                    <th className="col-hide-sm">Email</th>
                    <th className="col-hide-sm">Phone</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((item) => {
                    const fullName =
                      `${item.student.firstName || ''} ${item.student.middleName || ''} ${item.student.lastName || ''}`
                        .trim() || 'N/A'
                    return (
                      <tr key={item.enrollmentId}>
                        <td><div className="subj-title">{item.student.stdRegNumber}</div></td>
                        <td>
                          <div className="subj-title">{fullName}</div>
                          <div className="subj-sub col-show-sm">{item.student.email || 'No email'}</div>
                        </td>
                        <td className="col-hide-sm">
                          <span className="subj-sub">{item.student.email || 'N/A'}</span>
                        </td>
                        <td className="col-hide-sm">
                          <span className="subj-sub">{item.student.phone || 'N/A'}</span>
                        </td>
                        <td>
                          <span
                            className={`badge ${item.status === 'enrolled' ? 'success' : ''}`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'assessments' && (
        <div className="card">
          <div className="card-toolbar">
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {assessments?.length ?? 0} assessments
            </span>
            <button type="button" className="btn small secondary" onClick={() => setCreateOpen(true)}>
              <AddRounded />
              New assessment
            </button>
          </div>
          {loadingAssessments ? (
            <TableSkeleton label="Loading assessments" columns={4} rows={4} />
          ) : (
            <AssessmentList
              rows={assessmentRows}
              onDelete={setPendingDelete}
              emptyMessage="No assessments for this course yet."
            />
          )}
        </div>
      )}

      <CreateAssessmentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        allocations={[
          {
            id: allocation.id,
            label: `${course.code} — ${course.name} · ${section.name}`,
          },
        ]}
        defaultAllocationId={allocation.id}
        onCreated={() => {
          setFeedback({ severity: 'success', message: 'Assessment created.' })
          if (tab !== 'assessments') navigate(`/courses/${allocation.id}?tab=assessments`)
        }}
      />

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete assessment"
        message={
          pendingDelete
            ? `Delete “${pendingDelete.title}”? Any entered marks will be removed. This cannot be undone.`
            : ''
        }
        confirmLabel={deleteMutation.isPending ? 'Deleting…' : 'Delete'}
        loading={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <Snackbar
        open={Boolean(feedback)}
        autoHideDuration={3500}
        onClose={() => setFeedback(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={feedback?.severity ?? 'success'}
          variant="filled"
          onClose={() => setFeedback(null)}
        >
          {feedback?.message}
        </Alert>
      </Snackbar>
    </>
  )
}
