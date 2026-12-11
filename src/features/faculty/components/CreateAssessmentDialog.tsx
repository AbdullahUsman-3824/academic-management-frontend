import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import { useAssessmentCategories, useCreateAssessment } from '../hooks/useFacultyQueries'
import type { Assessment } from '../api/faculty'

export type AllocationOption = { id: string; label: string }

type Props = {
  open: boolean
  onClose: () => void
  allocations: AllocationOption[]
  defaultAllocationId?: string
  onCreated?: (assessment: Assessment) => void
}

function errorMessage(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } }
  const message = response.response?.data?.message
  return Array.isArray(message)
    ? message.join(', ')
    : message || 'Could not create the assessment. Please try again.'
}

export default function CreateAssessmentDialog({
  open,
  onClose,
  allocations,
  defaultAllocationId,
  onCreated,
}: Props) {
  const [allocationId, setAllocationId] = useState(defaultAllocationId ?? '')
  const [categoryId, setCategoryId] = useState('')
  const [title, setTitle] = useState('')
  const [totalMarks, setTotalMarks] = useState('')
  const [assessmentDate, setAssessmentDate] = useState('')
  const [error, setError] = useState('')

  const { data: categories } = useAssessmentCategories()
  const createMutation = useCreateAssessment()

  useEffect(() => {
    if (!open) return
    setAllocationId(defaultAllocationId ?? allocations[0]?.id ?? '')
    setCategoryId('')
    setTitle('')
    setTotalMarks('')
    setAssessmentDate('')
    setError('')
  }, [open, defaultAllocationId, allocations])

  const close = () => {
    if (!createMutation.isPending) onClose()
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const marks = Number(totalMarks)
    if (!allocationId || !categoryId || !title.trim()) {
      setError('Course, category and title are required.')
      return
    }
    if (!Number.isFinite(marks) || marks <= 0) {
      setError('Total marks must be a number greater than 0.')
      return
    }

    try {
      const assessment = await createMutation.mutateAsync({
        courseAllocationId: allocationId,
        assessmentCategoryId: categoryId,
        title: title.trim(),
        totalMarks: marks,
        assessmentDate: assessmentDate || undefined,
      })
      onCreated?.(assessment)
      onClose()
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      className="fac-dialog"
      aria-labelledby="create-assessment-title"
    >
      <form onSubmit={submit} noValidate>
        <DialogTitle id="create-assessment-title" sx={{ fontWeight: 700 }}>
          New assessment
        </DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            select
            label="Course"
            value={allocationId}
            onChange={(event) => setAllocationId(event.target.value)}
            disabled={Boolean(defaultAllocationId)}
            required
            fullWidth
          >
            {allocations.map((option) => (
              <MenuItem key={option.id} value={option.id}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Assessment category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
            fullWidth
          >
            {(categories ?? []).map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name} ({category.weightage}%)
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Title"
            placeholder="e.g. Quiz 1, Mid-term exam"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Total marks"
            type="number"
            value={totalMarks}
            onChange={(event) => setTotalMarks(event.target.value)}
            slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            required
            fullWidth
          />
          <TextField
            label="Assessment date"
            type="date"
            value={assessmentDate}
            onChange={(event) => setAssessmentDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={close} disabled={createMutation.isPending} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            startIcon={<AddRounded />}
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? 'Creating…' : 'Create assessment'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
