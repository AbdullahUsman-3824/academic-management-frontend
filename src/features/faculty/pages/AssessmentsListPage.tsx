import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import AddRounded from '@mui/icons-material/AddRounded'
import PageHeader from '../components/PageHeader'
import AssessmentList from '../components/AssessmentList'
import CreateAssessmentDialog from '../components/CreateAssessmentDialog'
import ConfirmationDialog from '../../../components/modals/ConfirmationDialog'
import { TableSkeleton } from '../../../components/loading'
import {
  useAllFacultyAssessments,
  useDeleteAssessment,
} from '../hooks/useFacultyQueries'
import type { Assessment } from '../api/faculty'

type Feedback = { severity: 'success' | 'error'; message: string }

export default function AssessmentsListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const allocationFilter = searchParams.get('allocation') ?? ''
  const [createOpen, setCreateOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Assessment | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const { allocations, rows, isLoading, isError, refetch } = useAllFacultyAssessments()
  const deleteMutation = useDeleteAssessment()

  const allocationOptions = useMemo(
    () =>
      allocations.map((allocation) => ({
        id: allocation.id,
        label: `${allocation.course.code} — ${allocation.course.name} · ${allocation.section.name}`,
      })),
    [allocations],
  )

  const visibleRows = allocationFilter
    ? rows.filter((row) => row.allocation.id === allocationFilter)
    : rows

  const draftCount = visibleRows.filter((row) => row.assessment.status === 'draft').length

  const setFilter = (value: string) => {
    if (value) {
      setSearchParams({ allocation: value })
    } else {
      setSearchParams({})
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    try {
      await deleteMutation.mutateAsync(pendingDelete.id)
      setFeedback({ severity: 'success', message: 'Assessment deleted.' })
      setPendingDelete(null)
    } catch {
      setFeedback({ severity: 'error', message: 'Could not delete the assessment.' })
      setPendingDelete(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Assessments"
        subtitle={
          isLoading
            ? 'Loading your assessments…'
            : `${visibleRows.length} assessment${visibleRows.length === 1 ? '' : 's'} · ${draftCount} awaiting marks`
        }
        actions={
          <button type="button" className="btn" onClick={() => setCreateOpen(true)}>
            <AddRounded />
            New assessment
          </button>
        }
      />

      <div className="card">
        <div className="card-toolbar">
          <select
            className="search-input"
            aria-label="Filter by course"
            value={allocationFilter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">All courses</option>
            {allocations.map((allocation) => (
              <option key={allocation.id} value={allocation.id}>
                {allocation.course.code} · {allocation.section.name} ({allocation.course.name})
              </option>
            ))}
          </select>
          <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {allocations.length} course{allocations.length === 1 ? '' : 's'} assigned
          </span>
        </div>

        {isLoading ? (
          <TableSkeleton
            label="Loading assessments"
            headers={['Assessment', 'Course', 'Type', 'Date', 'Status', '']}
            rows={5}
          />
        ) : isError ? (
          <div className="empty-state">
            <p>Could not load your assessments.</p>
            <button type="button" className="btn secondary" onClick={refetch}>
              Try again
            </button>
          </div>
        ) : (
          <AssessmentList
            rows={visibleRows}
            showCourse
            onDelete={setPendingDelete}
            emptyMessage={
              allocationFilter
                ? 'No assessments for this course yet.'
                : 'No assessments yet. Create your first one to start entering marks.'
            }
          />
        )}
      </div>

      <CreateAssessmentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        allocations={allocationOptions}
        defaultAllocationId={allocationFilter || undefined}
        onCreated={() => setFeedback({ severity: 'success', message: 'Assessment created.' })}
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
