import { createContext, useCallback, useContext, useState } from "react"

const ToastContext = createContext(null)

let idCounter = 0

export const ToastProvider = ({ children }) => {
    const [ toasts, setToasts ] = useState([])

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
    }, [])

    const showToast = useCallback((message, type = "info", duration = 4000) => {
        const id = ++idCounter
        setToasts((prev) => [ ...prev, { id, message, type } ])
        if (duration) {
            setTimeout(() => dismiss(id), duration)
        }
        return id
    }, [ dismiss ])

    const toast = {
        success: (msg, duration) => showToast(msg, "success", duration),
        error: (msg, duration) => showToast(msg, "error", duration),
        info: (msg, duration) => showToast(msg, "info", duration)
    }

    return (
        <ToastContext.Provider value={{ toasts, toast, dismiss }}>
            {children}
            <div className="toast-container">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast--${t.type}`} onClick={() => dismiss(t.id)}>
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export const useToast = () => {
    const context = useContext(ToastContext)
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider")
    }
    return context.toast
}
