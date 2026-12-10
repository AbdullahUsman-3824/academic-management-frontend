import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Breadcrumbs from '@mui/material/Breadcrumbs'

export type Crumb = { label: string; to?: string }

type Props = {
  title: string
  subtitle?: ReactNode
  crumbs?: Crumb[]
  actions?: ReactNode
  leading?: ReactNode
}

export default function PageHeader({ title, subtitle, crumbs, actions, leading }: Props) {
  return (
    <>
      {crumbs && crumbs.length > 0 && (
        <Breadcrumbs
          className="page-crumbs"
          aria-label="Breadcrumb"
          separator="/"
        >
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1
            if (isLast || !crumb.to) {
              return (
                <span key={`${crumb.label}-${index}`} className="crumb-current">
                  {crumb.label}
                </span>
              )
            }
            return (
              <Link key={`${crumb.label}-${index}`} to={crumb.to}>
                {crumb.label}
              </Link>
            )
          })}
        </Breadcrumbs>
      )}
      <div className="page-head">
        <div className="page-head__main" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {leading}
          <div style={{ minWidth: 0 }}>
            <h1>{title}</h1>
            {subtitle && <div className="page-head__sub">{subtitle}</div>}
          </div>
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </>
  )
}
