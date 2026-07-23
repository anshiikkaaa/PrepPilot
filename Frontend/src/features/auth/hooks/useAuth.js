import { useContext, useEffect, useState } from "react"
import { AuthContext } from "../auth.context"
import {
    login, register, logout, logoutAll, getMe,
    updateProfile, changePassword
} from "../services/auth.api"

function getErrorMessage(err, fallback) {
    return err?.response?.data?.message || fallback
}

export const useAuth = () => {

    const context = useContext(AuthContext)

    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider")
    }

    const { user, setUser, loading, setLoading } = context
    const [ error, setError ] = useState(null)
    const [ usage, setUsage ] = useState(null)

    async function runAction(action, fallbackErrorMessage) {
        setError(null)
        try {
            const data = await action()
            return { success: true, data }
        } catch (err) {
            const message = getErrorMessage(err, fallbackErrorMessage)
            setError(message)
            return { success: false, message }
        }
    }

    const handleLogin = async ({ email, password, rememberMe }) => {
        setLoading(true)
        const result = await runAction(() => login({ email, password, rememberMe }), "Login failed. Please try again.")
        if (result.success) setUser(result.data.user)
        setLoading(false)
        return result.success
    }

    const handleRegister = async ({ username, email, password }) => {
        setLoading(true)
        const result = await runAction(() => register({ username, email, password }), "Registration failed. Please try again.")
        if (result.success) setUser(result.data.user)
        setLoading(false)
        return result.success
    }

    const handleLogout = async () => {
        setLoading(true)
        try {
            await logout()
        } catch (err) {
        } finally {
            setUser(null)
            setLoading(false)
        }
    }

    const handleLogoutAll = async () => {
        const result = await runAction(() => logoutAll(), "Failed to log out of all devices.")
        if (result.success) setUser(null)
        return result.success
    }

    const handleUpdateProfile = async ({ username, email }) => {
        const result = await runAction(() => updateProfile({ username, email }), "Failed to update profile.")
        if (result.success) setUser(result.data.user)
        return result
    }

    const handleChangePassword = async ({ currentPassword, newPassword }) => {
        return runAction(() => changePassword({ currentPassword, newPassword }), "Failed to change password.")
    }

    useEffect(() => {

        const getAndSetUser = async () => {
            try {
                const data = await getMe()
                setUser(data.user)
                if (data.usage) setUsage(data.usage)
            } catch (err) {
                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        getAndSetUser()

    }, [])

    return {
        user, loading, error, usage,
        handleRegister, handleLogin, handleLogout, handleLogoutAll,
        handleUpdateProfile, handleChangePassword
    }
}
