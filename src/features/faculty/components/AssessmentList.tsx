import { useNavigate, Link } from 'react-router-dom'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import AssignmentRounded from '@mui/icons-material/AssignmentRounded'
import type { Assessment, CourseAllocation } from '../api/faculty'
import { formatInstitutionDate } from '../../../shared/institution/InstitutionSettingsProvider'

export type AssessmentRow = {
  assessment: Assessment
  allocation: CourseAllocation
}

type Props = {
  rows: AssessmentRow[]
  showCourse?: boolean
  onDelete?: (assessment: Assessment) => void
  emptyMessage?: string
}

export default function AssessmentList({
  rows,
  showCourse = false,
  onDelete,
  emptyMessage = 'No assessments yet.',
}: Props) {
  const navigate = useNavigate()

  if (rows.length === 0) {
    return (
      <div className="empty-state">
        <AssignmentRounded />
        <p>{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Assessment</th>
            {showCourse && <th>Course</th>}
            <th>Category</th>
            <th>Total marks</th>
            <th className="col-hide-sm">Date</th>
            <th>Status</th>
            <th>Entered</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ assessment, allocation }) => (
            <tr key={assessment.id}>
              <td>
                <div className="subj-title">{assessment.title}</div>
                {showCourse && (
                  <div className="subj-sub col-show-sm">
                    {allocation.course.code} · {allocation.section.name}
                  </div>
                )}
              </td>
              {showCourse && (
                <td>
                  <Link className="subj-title" to={`/courses/${allocation.id}`}>
                    {allocation.course.code}
                  </Link>
                  <div className="subj-sub">
                    {allocation.section.name} · {allocation.section.batch.name}
                  </div>
                </td>
              )}
              <td>
                <span className="badge">{assessment.assessmentCategory.name}</span>
              </td>
              <td>{assessment.totalMarks}</td>
              <td className="col-hide-sm">
                {assessment.assessmentDate
                  ? formatInstitutionDate(assessment.assessmentDate)
                  : '—'}
              </td>
              <td>
                <span className={`badge ${assessment.status === 'submitted' ? 'success' : ''}`}>
                  {assessment.status}
                </span>
              </td>
              <td>{assessment._count?.studentMarks ?? 0} students</td>
              <td>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn small secondary"
                    onClick={() => navigate(`/assessments/${assessment.id}/marks`)}
                  >
                    <EditNoteRounded />
                    Enter marks
                  </button>
                  {onDelete && assessment.status === 'draft' && (
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => onDelete(assessment)}
                      aria-label={`Delete ${assessment.title}`}
                    >
                      <DeleteOutlineRounded />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
