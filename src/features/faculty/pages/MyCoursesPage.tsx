import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AssignmentRounded from '@mui/icons-material/AssignmentRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import MenuBookRounded from '@mui/icons-material/MenuBookRounded'
import PageHeader from '../components/PageHeader'
import { useFacultyTeachingLoad } from '../hooks/useFacultyQueries'
import { TableSkeleton } from '../../../components/loading'

export default function MyCoursesPage() {
  const navigate = useNavigate()
  const { data: teachingLoad, isLoading, isError, refetch } = useFacultyTeachingLoad()
  const [search, setSearch] = useState('')

  const allocations = useMemo(() => teachingLoad?.allocations ?? [], [teachingLoad?.allocations])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return allocations
    return allocations.filter(
      (allocation) =>
        allocation.course.code.toLowerCase().includes(query) ||
        allocation.course.name.toLowerCase().includes(query) ||
        allocation.section.name.toLowerCase().includes(query) ||
        allocation.section.batch.name.toLowerCase().includes(query),
    )
  }, [allocations, search])

  return (
    <>
      <PageHeader
        title="My Courses"
        subtitle={
          isLoading
            ? 'Loading your courses…'
            : `${allocations.length} course${allocations.length === 1 ? '' : 's'} · ${teachingLoad?.totalCreditHours ?? 0} credit hours this session`
        }
        actions={
          <Link className="btn secondary" to="/assessments">
            <AssignmentRounded />
            All assessments
          </Link>
        }
      />

      <div className="card">
        <div className="card-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by code, course, section or batch…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {filtered.length} of {allocations.length} courses
          </span>
        </div>

        {isLoading ? (
          <TableSkeleton label="Loading courses" columns={5} rows={4} />
        ) : isError ? (
          <div className="empty-state">
            <p>Could not load your courses.</p>
            <button type="button" className="btn secondary" onClick={() => void refetch()}>
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <MenuBookRounded />
            <p>
              {search
                ? 'No courses match your search.'
                : 'No courses are assigned to you for this session.'}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Course code</th>
                  <th>Course name</th>
                  <th className="col-hide-sm">Section</th>
                  <th className="col-hide-sm">Batch</th>
                  <th>Credits</th>
                  <th className="col-hide-sm">Semester</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((allocation) => (
                  <tr
                    key={allocation.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/courses/${allocation.id}`)}
                  >
                    <td><div className="subj-title">{allocation.course.code}</div></td>
                    <td>
                      <div className="subj-title">{allocation.course.name}</div>
                      <div className="subj-sub col-show-sm">
                        {allocation.section.name} · {allocation.section.batch.name} · Sem{' '}
                        {allocation.semesterNumber}
                      </div>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">{allocation.section.name}</span>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">{allocation.section.batch.name}</span>
                    </td>
                    <td>
                      <span className="credit-pill">{allocation.course.creditHours} cr</span>
                    </td>
                    <td className="col-hide-sm">
                      <span className="subj-sub">Semester {allocation.semesterNumber}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link
                          className="btn small secondary"
                          to={`/assessments?allocation=${allocation.id}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <AssignmentRounded />
                          Assessments
                        </Link>
                        <button
                          type="button"
                          className="btn small secondary"
                          onClick={(event) => {
                            event.stopPropagation()
                            navigate(`/courses/${allocation.id}`)
                          }}
                        >
                          Open
                          <ChevronRightRounded />
                        </button>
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
