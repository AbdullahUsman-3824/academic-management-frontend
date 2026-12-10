import { useState } from 'react'
import { useFacultyProfile } from '../hooks/useFacultyQueries'
import LockOutlined from '@mui/icons-material/LockOutlined'
import { Alert } from '@mui/material'
import PageHeader from '../components/PageHeader'
import PasswordChangeDialog from '../../common/PasswordChangeDialog'
import { formatInstitutionDate } from '../../../shared/institution/InstitutionSettingsProvider'
import { ProfileSkeleton } from '../../../components/loading'

type FieldGroup = {
  heading: string
  fields: { label: string; value: string }[]
}

function ProfilePage() {
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [passwordUpdated, setPasswordUpdated] = useState(false)
  const { data: faculty, isLoading } = useFacultyProfile()

  if (isLoading) {
    return <ProfileSkeleton label="Loading profile" fields={8} />
  }

  if (!faculty) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--ink-faint)' }}>
        Faculty profile not found
      </div>
    )
  }

  const getFullName = () => {
    return `${faculty.firstName || ''} ${faculty.middleName || ''} ${faculty.lastName || ''}`.trim() || 'N/A'
  }

  const getInitials = () => {
    const first = faculty.firstName?.[0] || ''
    const last = faculty.lastName?.[0] || ''
    return (first + last).toUpperCase() || 'F'
  }

  const formatDate = (dateString?: string) => dateString ? formatInstitutionDate(dateString) : 'N/A'

  const fieldGroups: FieldGroup[] = [
    {
      heading: 'Personal Information',
      fields: [
        { label: 'Full Name', value: getFullName() },
        { label: 'Employee Number', value: faculty.employeeNumber || 'N/A' },
        { label: 'Email', value: faculty.email || 'N/A' },
        { label: 'Phone', value: faculty.phone || 'N/A' },
      ],
    },
    {
      heading: 'Professional Information',
      fields: [
        { label: 'Designation', value: faculty.designation || 'N/A' },
        { label: 'Qualification', value: faculty.qualification || 'N/A' },
        { label: 'Joining Date', value: formatDate(faculty.joiningDate) },
        { label: 'Status', value: faculty.status || 'N/A' },
      ],
    },
    {
      heading: 'Account Information',
      fields: [
        { label: 'Username', value: faculty.user.username || 'N/A' },
      ],
    },
  ]

  return (
    <>
      <PageHeader
        leading={
          <div
            className="avatar"
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--green-900)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {getInitials()}
          </div>
        }
        title={getFullName()}
        subtitle={`${faculty.employeeNumber} · ${faculty.designation || 'Faculty'}`}
      />

      <div className="profile-grid">
        {fieldGroups.map((group) => (
          <div className="card" key={group.heading}>
            <div className="card-head">
              <h2>{group.heading}</h2>
            </div>
            <div className="profile-fields">
              {group.fields.map((field) => (
                <div className="profile-field" key={field.label}>
                  <div className="profile-field__label">{field.label}</div>
                  <div className="profile-field__value">{field.value}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {passwordUpdated && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Your password has been updated.
        </Alert>
      )}
      <section className="profile-security-card">
        <div className="profile-security-icon" aria-hidden="true">
          <LockOutlined />
        </div>
        <div className="profile-security-copy">
          <h2>Password &amp; security</h2>
          <p>Update your sign-in password to keep your account secure.</p>
        </div>
        <button
          type="button"
          className="btn profile-security-action"
          onClick={() => setPasswordDialogOpen(true)}
        >
          Change password
        </button>
      </section>
      <PasswordChangeDialog
        open={passwordDialogOpen}
        onClose={() => setPasswordDialogOpen(false)}
        onSuccess={() => setPasswordUpdated(true)}
      />

      <p className="profile-note">
        To update your information, please contact the Administrator's Office.
      </p>
    </>
  )
}

export default ProfilePage
