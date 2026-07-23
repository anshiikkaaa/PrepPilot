import { api } from "../../../lib/api"


export async function register({ username, email, password }) {
    const response = await api.post("/api/auth/register", {
        username, email, password
    })
    return response.data
}

export async function login({ email, password, rememberMe }) {
    const response = await api.post("/api/auth/login", {
        email, password, rememberMe
    })
    return response.data
}

export async function logout() {
    const response = await api.post("/api/auth/logout")
    return response.data
}

export async function logoutAll() {
    const response = await api.post("/api/auth/logout-all")
    return response.data
}

export async function getMe() {
    const response = await api.get("/api/auth/get-me")
    return response.data
}

export async function updateProfile({ username, email }) {
    const response = await api.patch("/api/auth/profile", { username, email })
    return response.data
}

export async function changePassword({ currentPassword, newPassword }) {
    const response = await api.patch("/api/auth/change-password", { currentPassword, newPassword })
    return response.data
}
