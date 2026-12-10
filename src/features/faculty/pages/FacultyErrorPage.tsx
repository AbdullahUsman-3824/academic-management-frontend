import { isRouteErrorResponse, useRouteError, Link } from 'react-router-dom'

export default function FacultyErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Something went wrong while loading this page.'

  return (
    <div className="student-portal" style={{ padding: 32 }}>
      <div className="card" style={{ maxWidth: 560, margin: '40px auto' }}>
        <div className="card-head">
          <h2>This page could not be loaded</h2>
        </div>
        <div className="card-body">
          <p style={{ margin: '0 0 18px', color: 'var(--ink-soft)', fontSize: 13 }}>
            {message}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <Link className="btn" to="/">
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
