import React from 'react'
import { useTheme } from './theme.context'

const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme()

    return (
        <button
            type="button"
            className="button ghost-button theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle dark/light mode"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            {theme === 'dark' ? '☀️' : '🌙'}
        </button>
    )
}

export default ThemeToggle
