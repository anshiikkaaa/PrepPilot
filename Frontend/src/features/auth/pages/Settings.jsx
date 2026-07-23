import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../../../shared/toast/toast.context'
import ThemeToggle from '../../../shared/theme/ThemeToggle'

const Settings = () => {
    const { user, handleUpdateProfile, handleChangePassword, handleLogoutAll } = useAuth()
    const toast = useToast()
    const navigate = useNavigate()

    const [ username, setUsername ] = useState(user?.username || "")
    const [ email, setEmail ] = useState(user?.email || "")
    const [ savingProfile, setSavingProfile ] = useState(false)

    const [ currentPassword, setCurrentPassword ] = useState("")
    const [ newPassword, setNewPassword ] = useState("")
    const [ changingPassword, setChangingPassword ] = useState(false)

    if (!user) return null

    const handleProfileSubmit = async (e) => {
        e.preventDefault()
        setSavingProfile(true)
        const result = await handleUpdateProfile({ username, email })
        setSavingProfile(false)
        if (result.success) {
            toast.success("Profile updated.")
        } else {
            toast.error(result.message)
        }
    }

    const handlePasswordSubmit = async (e) => {
        e.preventDefault()
        setChangingPassword(true)
        const result = await handleChangePassword({ currentPassword, newPassword })
        setChangingPassword(false)
        if (result.success) {
            toast.success("Password changed.")
            setCurrentPassword("")
            setNewPassword("")
        } else {
            toast.error(result.message)
        }
    }

    const handleLogoutAllClick = async () => {
        const success = await handleLogoutAll()
        if (success) {
            toast.info("Logged out of all devices.")
            navigate('/login')
        }
    }

    return (
        <main style={{ alignItems: 'flex-start', paddingTop: '4rem' }}>
            <div className="form-container" style={{ minWidth: 400 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1>Settings</h1>
                    <ThemeToggle />
                </div>

                <p><Link to={"/"}>&larr; Back to dashboard</Link></p>

                <h2>Profile</h2>
                <form onSubmit={handleProfileSubmit}>
                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <button className="button primary-button" disabled={savingProfile}>
                        {savingProfile ? "Saving..." : "Save profile"}
                    </button>
                </form>

                <h2>Change Password</h2>
                <form onSubmit={handlePasswordSubmit}>
                    <div className="input-group">
                        <label htmlFor="currentPassword">Current password</label>
                        <input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="newPassword">New password</label>
                        <input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} required />
                    </div>
                    <button className="button primary-button" disabled={changingPassword}>
                        {changingPassword ? "Updating..." : "Change password"}
                    </button>
                </form>

                <h2>Sessions</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    Signed in on this device. If you think another device is using your account, you can sign out everywhere.
                </p>
                <button className="button danger-button" onClick={handleLogoutAllClick}>
                    Log out of all devices
                </button>
            </div>
        </main>
    )
}

export default Settings
