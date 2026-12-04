import { useEffect, useState } from 'react'
import type { AppRole } from '../data/learning'
import { supabase } from '../lib/supabase'

interface AdminHomeProps {
  displayName: string
}

interface ProfileRecord {
  id: string
  display_name: string
  created_at: string
}

interface RoleRecord {
  user_id: string
  role_id: AppRole
}

interface CourseRecord {
  id: string
  title: string
}

export function AdminHome({ displayName }: AdminHomeProps) {
  const [profiles, setProfiles] = useState<ProfileRecord[]>([])
  const [roles, setRoles] = useState<RoleRecord[]>([])
  const [courseCount, setCourseCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadOverview() {
      try {
        const [profilesResult, rolesResult, coursesResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, display_name, created_at')
            .order('created_at', { ascending: false })
            .returns<ProfileRecord[]>(),
          supabase
            .from('profile_roles')
            .select('user_id, role_id')
            .returns<RoleRecord[]>(),
          supabase
            .from('courses')
            .select('id, title')
            .returns<CourseRecord[]>(),
        ])

        if (profilesResult.error) throw new Error(`Could not load user profiles: ${profilesResult.error.message}`)
        if (rolesResult.error) throw new Error(`Could not load user roles: ${rolesResult.error.message}`)
        if (coursesResult.error) throw new Error(`Could not load courses: ${coursesResult.error.message}`)

        if (active) {
          setProfiles(profilesResult.data)
          setRoles(rolesResult.data)
          setCourseCount(coursesResult.data.length)
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load admin overview.')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadOverview()
    return () => {
      active = false
    }
  }, [])

  const countRole = (role: AppRole) => roles.filter((entry) => entry.role_id === role).length

  return (
    <section className="staff-home">
      <header className="welcome-row">
        <div>
          <p className="eyebrow">PLATFORM ADMINISTRATION</p>
          <h1>Welcome, {displayName}</h1>
          <p className="muted">A live overview of platform accounts and published learning content.</p>
        </div>
      </header>

      <div className="learning-stats">
        <article className="stat-card">
          <span className="stat-number">{profiles.length}</span>
          <span className="stat-label">Accounts</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{countRole('teacher')}</span>
          <span className="stat-label">Teachers</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{countRole('student')}</span>
          <span className="stat-label">Students</span>
        </article>
        <article className="stat-card">
          <span className="stat-number">{courseCount}</span>
          <span className="stat-label">Courses</span>
        </article>
      </div>

      {isLoading && <p className="status">Loading platform records…</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
      {!isLoading && !error && (
        <section className="admin-accounts">
          <div className="content-heading">
            <div>
              <p className="eyebrow">USER DIRECTORY</p>
              <h2>Profiles and assigned roles</h2>
            </div>
          </div>
          <div className="account-table-wrap">
            <table className="account-table">
              <thead>
                <tr><th>Name</th><th>Role</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {profiles.map((profile) => (
                  <tr key={profile.id}>
                    <td>{profile.display_name}</td>
                    <td>
                      {roles
                        .filter((entry) => entry.user_id === profile.id)
                        .map((entry) => entry.role_id)
                        .join(', ') || 'No role'}
                    </td>
                    <td>{new Date(profile.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!profiles.length && <p className="notice">No user profiles are available.</p>}
          </div>
        </section>
      )}
    </section>
  )
}
