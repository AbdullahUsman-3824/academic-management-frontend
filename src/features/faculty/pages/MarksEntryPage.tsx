import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import SaveRounded from '@mui/icons-material/SaveRounded'
import SendRounded from '@mui/icons-material/SendRounded'
import GroupsRounded from '@mui/icons-material/GroupsRounded'
import FactCheckRounded from '@mui/icons-material/FactCheckRounded'
import PendingActionsRounded from '@mui/icons-material/PendingActionsRounded'
import InsightsRounded from '@mui/icons-material/InsightsRounded'
import { TableSkeleton, ButtonLoader } from '../../../components/loading'
import PersonSearchRounded from '@mui/icons-material/PersonSearchRounded'
import PageHeader from '../components/PageHeader'
import ConfirmationDialog from '../../../components/modals/ConfirmationDialog'
import {
  useAssessmentDetails,
  useBulkMarkEntry,
  useSubmitAssessment,
} from '../hooks/useFacultyQueries'
import { formatInstitutionDate } from '../../../shared/institution/InstitutionSettingsProvider'

type Feedback = { severity: 'success' | 'error'; message: string }

export default function MarksEntryPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>()
  const navigate = useNavigate()
  const [searchStudent, setSearchStudent] = useState('')
  const [editingMarks, setEditingMarks] = useState<Record<string, number>>({})
  const [editingRemarks, setEditingRemarks] = useState<Record<string, string>>({})
  const [hasChanges, setHasChanges] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const { data: assessmentData, isLoading } = useAssessmentDetails(assessmentId || null)
  const bulkMarkMutation = useBulkMarkEntry()
  const submitAssessmentMutation = useSubmitAssessment()

  useEffect(() => {
    if (!assessmentData) return
    const marks: Record<string, number> = {}
    const remarks: Record<string, string> = {}
    assessmentData.students.forEach((student) => {
      if (student.mark) {
        marks[student.studentId] = Number(student.mark.marksObtained)
        if (student.mark.remarks) {
          remarks[student.studentId] = student.mark.remarks
        }
      }
    })
    setEditingMarks(marks)
    setEditingRemarks(remarks)
    setHasChanges(false)
  }, [assessmentData])

  const students = useMemo(() => assessmentData?.students ?? [], [assessmentData?.students])
  const assessment = assessmentData?.assessment
  const statistics = assessmentData?.statistics

  const filteredStudents = useMemo(() => {
    const query = searchStudent.trim().toLowerCase()
    if (!query) return students
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query),
    )
  }, [students, searchStudent])

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body" aria-busy="true">
          <TableSkeleton label="Loading assessment" columns={4} rows={8} />
        </div>
      </div>
    )
  }

  if (!assessmentData || !assessment) {
    return (
      <div className="card">
        <div className="empty-state">
          <p>Assessment not found or you no longer have access to it.</p>
          <Link className="btn secondary" to="/assessments">
            Back to assessments
          </Link>
        </div>
      </div>
    )
  }

  const course = assessment.courseAllocation.batchCourseAssignment?.course
  const section = assessment.courseAllocation.section
  const courseLabel = course?.code ?? 'Course'
  const isSubmitted = assessment.status === 'submitted'
  const stats = statistics ?? { totalStudents: 0, marksEntered: 0, pending: 0, averageMarks: 0 }

  const handleMarkChange = (studentId: string, value: string) => {
    if (value === '') {
      setEditingMarks((prev) => {
        const next = { ...prev }
        delete next[studentId]
        return next
      })
      setHasChanges(true)
      return
    }
    const numeric = Number(value)
    if (Number.isFinite(numeric) && numeric >= 0 && numeric <= Number(assessment.totalMarks)) {
      setEditingMarks((prev) => ({ ...prev, [studentId]: numeric }))
      setHasChanges(true)
    }
  }

  const handleRemarkChange = (studentId: string, value: string) => {
    setEditingRemarks((prev) => ({ ...prev, [studentId]: value }))
    setHasChanges(true)
  }

  const handleSaveAll = async () => {
    const marks = Object.entries(editingMarks).map(([studentId, marksObtained]) => ({
      studentId,
      marksObtained,
      remarks: editingRemarks[studentId] || undefined,
    }))

    if (marks.length === 0) {
      setFeedback({ severity: 'error', message: 'Enter at least one mark before saving.' })
      return
    }

    try {
      await bulkMarkMutation.mutateAsync({ assessmentId: assessmentId!, marks })
      setHasChanges(false)
      setFeedback({
        severity: 'success',
        message: `Saved marks for ${marks.length} student${marks.length === 1 ? '' : 's'}.`,
      })
    } catch {
      setFeedback({ severity: 'error', message: 'Could not save marks. Please try again.' })
    }
  }

  const handleSubmit = async () => {
    try {
      await submitAssessmentMutation.mutateAsync(assessmentId!)
      setConfirmSubmit(false)
      navigate('/assessments')
    } catch {
      setConfirmSubmit(false)
      setFeedback({ severity: 'error', message: 'Could not submit the assessment.' })
    }
  }

  const unsavedLabel = hasChanges
    ? `Unsaved changes in ${Object.keys(editingMarks).length} of ${students.length} students`
    : 'All changes saved.'

  return (
    <>
      <PageHeader
        crumbs={[
          { label: 'Assessments', to: '/assessments' },
          {
            label: `${courseLabel}${section?.name ? ` · ${section.name}` : ''}`,
            to: `/courses/${assessment.courseAllocationId}`,
          },
          { label: assessment.title },
        ]}
        title={assessment.title}
        subtitle={
          <>
            {assessment.assessmentCategory.name} · {assessment.totalMarks} marks
            {assessment.assessmentDate
              ? ` · ${formatInstitutionDate(assessment.assessmentDate)}`
              : ''}
          </>
        }
        actions={
          <span className={`badge ${isSubmitted ? 'success' : ''}`}>{assessment.status}</span>
        }
      />

      <div className="kpi-grid">
        <div className="kpi">
          <div className="kpi__icon"><GroupsRounded /></div>
          <div>
            <div className="kpi__value">{stats.totalStudents}</div>
            <div className="kpi__label">Students</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><FactCheckRounded /></div>
          <div>
            <div className="kpi__value">{stats.marksEntered}</div>
            <div className="kpi__label">Marks entered</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><PendingActionsRounded /></div>
          <div>
            <div className="kpi__value">{stats.pending}</div>
            <div className="kpi__label">Pending</div>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi__icon"><InsightsRounded /></div>
          <div>
            <div className="kpi__value">
              {stats.averageMarks > 0 ? stats.averageMarks.toFixed(2) : '—'}
            </div>
            <div className="kpi__label">Average marks</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search students…"
            value={searchStudent}
            onChange={(event) => setSearchStudent(event.target.value)}
          />
          <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {filteredStudents.length} of {students.length} students
          </span>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="empty-state">
            <PersonSearchRounded />
            <p>
              {students.length === 0
                ? 'No students are enrolled in this course, so there are no marks to enter.'
                : 'No students match your search.'}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Roll no</th>
                  <th>Student name</th>
                  <th>Section</th>
                  <th style={{ minWidth: 150 }}>Marks obtained</th>
                  <th style={{ minWidth: 200 }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.studentId}>
                    <td>{student.rollNumber}</td>
                    <td>{student.name}</td>
                    <td>{student.section}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max={assessment.totalMarks}
                        step="0.01"
                        value={editingMarks[student.studentId] ?? ''}
                        onChange={(event) => handleMarkChange(student.studentId, event.target.value)}
                        disabled={isSubmitted}
                        placeholder={`0 – ${assessment.totalMarks}`}
                        style={{ width: '100%', maxWidth: 120 }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={editingRemarks[student.studentId] ?? ''}
                        onChange={(event) => handleRemarkChange(student.studentId, event.target.value)}
                        disabled={isSubmitted}
                        placeholder="Optional remarks"
                        style={{ width: '100%' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!isSubmitted && (
        <div className="marks-action-bar">
          <span className="marks-action-bar__status">{unsavedLabel}</span>
          <div className="marks-action-bar__buttons">
            <button
              type="button"
              className="btn secondary"
              onClick={handleSaveAll}
              disabled={!hasChanges || bulkMarkMutation.isPending}
            >
              <SaveRounded />
              {bulkMarkMutation.isPending ? (
                <ButtonLoader label="Saving marks">Saving…</ButtonLoader>
              ) : (
                'Save changes'
              )}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmSubmit(true)}
              disabled={submitAssessmentMutation.isPending}
            >
              <SendRounded />
              {submitAssessmentMutation.isPending ? (
                <ButtonLoader label="Submitting assessment">Submitting…</ButtonLoader>
              ) : (
                'Submit assessment'
              )}
            </button>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={confirmSubmit}
        tone="primary"
        title="Submit assessment"
        message={
          stats.pending > 0
            ? `${stats.pending} student${stats.pending === 1 ? '' : 's'} still have no marks. Submit anyway? Marks become read-only after submission.`
            : 'Submit this assessment? Marks become read-only after submission.'
        }
        confirmLabel={submitAssessmentMutation.isPending ? 'Submitting…' : 'Submit'}
        loading={submitAssessmentMutation.isPending}
        onConfirm={handleSubmit}
        onCancel={() => setConfirmSubmit(false)}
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
