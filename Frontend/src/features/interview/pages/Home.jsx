import React, { useEffect, useRef, useState } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { useNavigate, Link } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import { useToast } from '../../../shared/toast/toast.context'
import ThemeToggle from '../../../shared/theme/ThemeToggle'

const Home = () => {

    const { loading, error, generateReport, reports, pagination, getReports, deleteReport, actionLoading } = useInterview()
    const { handleLogout } = useAuth()
    const toast = useToast()

    const [ jobDescription, setJobDescription ] = useState("")
    const [ selfDescription, setSelfDescription ] = useState("")
    const [ formError, setFormError ] = useState(null)
    const [ resumeFile, setResumeFile ] = useState(null)
    const resumeInputRef = useRef()

    const [ search, setSearch ] = useState("")
    const [ sortBy, setSortBy ] = useState("createdAt")
    const [ page, setPage ] = useState(1)
    const [ selectedIds, setSelectedIds ] = useState([])
    const [ deletingId, setDeletingId ] = useState(null)

    const navigate = useNavigate()

    useEffect(() => {
        const timeout = setTimeout(() => {
            getReports({ search, sortBy, order: "desc", page, limit: 10 })
        }, search ? 350 : 0) 
        return () => clearTimeout(timeout)
    }, [ search, sortBy, page ])

    const handleGenerateReport = async () => {
        setFormError(null)

        if (!jobDescription.trim()) {
            setFormError("Please paste the target job description.")
            return
        }

        if (!resumeFile && !selfDescription.trim()) {
            setFormError("Please provide either a resume or a self description.")
            return
        }

        const data = await generateReport({ jobDescription, selfDescription, resumeFile })

        if (data?._id) {
            navigate(`/interview/${data._id}`)
        }
    }

    const handleResumeChange = (e) => {
        const file = e.target.files[ 0 ] || null

        if (file && file.size > 5 * 1024 * 1024) {
            setFormError("That file is larger than 5MB. Please choose a smaller PDF.")
            e.target.value = ""
            setResumeFile(null)
            return
        }

        setFormError(null)
        setResumeFile(file)
    }

    const handleRemoveResume = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setResumeFile(null)
        if (resumeInputRef.current) resumeInputRef.current.value = ""
    }

    const handleDeleteClick = async (id, e) => {
        e.stopPropagation()
        if (!window.confirm("Delete this interview report? This can't be undone.")) return
        setDeletingId(id)
        const success = await deleteReport(id)
        setDeletingId(null)
        if (success) {
            toast.success("Report deleted.")
        } else {
            toast.error("Failed to delete report.")
        }
    }

    const toggleSelect = (id, e) => {
        e.stopPropagation()
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [ ...prev, id ].slice(-3))
    }

    const handleCompareClick = () => {
        if (selectedIds.length < 2) {
            toast.info("Select at least 2 reports to compare.")
            return
        }
        navigate(`/compare?ids=${selectedIds.join(",")}`)
    }

    if (loading && reports.length === 0) {
        return (
            <main className='loading-screen'>
                <h1>Loading your interview plan...</h1>
            </main>
        )
    }

    return (
        <div className='home-page'>

            {/* Top Bar */}
            <div className='top-bar'>
                <div className='top-bar__brand'>PrepPilot</div>
                <div className='top-bar__actions'>
                    <ThemeToggle />
                    <Link className='button secondary-button' to={"/settings"}>Settings</Link>
                    <button className='button secondary-button' onClick={handleLogout}>Logout</button>
                </div>
            </div>

            {/* Page Header */}
            <header className='page-header'>
                <h1>Create Your Custom <span className='highlight'>Interview Plan</span></h1>
                <p>Let our AI analyze the job requirements and your unique profile to build a winning strategy.</p>
            </header>

            {/* Main Card */}
            <div className='interview-card'>
                <div className='interview-card__body'>

                    {/* Left Panel - Job Description */}
                    <div className='panel panel--left'>
                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                            </span>
                            <h2>Target Job Description</h2>
                            <span className='badge badge--required'>Required</span>
                        </div>
                        <textarea
                            onChange={(e) => { setJobDescription(e.target.value) }}
                            value={jobDescription}
                            className='panel__textarea'
                            placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                            maxLength={5000}
                        />
                        <div className='char-counter'>{jobDescription.length} / 5000 chars</div>
                    </div>

                    {/* Vertical Divider */}
                    <div className='panel-divider' />

                    {/* Right Panel - Profile */}
                    <div className='panel panel--right'>
                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                            </span>
                            <h2>Your Profile</h2>
                        </div>

                        {/* Upload Resume */}
                        <div className='upload-section'>
                            <label className='section-label'>
                                Upload Resume
                                <span className='badge badge--best'>Best Results</span>
                            </label>
                            <label className={`dropzone ${resumeFile ? 'dropzone--filled' : ''}`} htmlFor='resume'>
                                {resumeFile ? (
                                    <>
                                        <span className='dropzone__icon dropzone__icon--success'>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><polyline points="9 15 11 17 15 13" /></svg>
                                        </span>
                                        <p className='dropzone__title dropzone__filename'>{resumeFile.name}</p>
                                        <p className='dropzone__subtitle'>{(resumeFile.size / (1024 * 1024)).toFixed(2)} MB &bull; click to replace</p>
                                        <button type='button' className='dropzone__remove' onClick={handleRemoveResume}>Remove</button>
                                    </>
                                ) : (
                                    <>
                                        <span className='dropzone__icon'>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
                                        </span>
                                        <p className='dropzone__title'>Click to upload or drag &amp; drop</p>
                                        <p className='dropzone__subtitle'>PDF only (Max 5MB)</p>
                                    </>
                                )}
                                <input
                                    ref={resumeInputRef}
                                    hidden
                                    type='file'
                                    id='resume'
                                    name='resume'
                                    accept='.pdf,application/pdf'
                                    onChange={handleResumeChange}
                                />
                            </label>
                        </div>

                        {/* OR Divider */}
                        <div className='or-divider'><span>OR</span></div>

                        {/* Quick Self-Description */}
                        <div className='self-description'>
                            <label className='section-label' htmlFor='selfDescription'>Quick Self-Description</label>
                            <textarea
                                onChange={(e) => { setSelfDescription(e.target.value) }}
                                value={selfDescription}
                                id='selfDescription'
                                name='selfDescription'
                                className='panel__textarea panel__textarea--short'
                                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                            />
                        </div>

                        {/* Info Box */}
                        <div className='info-box'>
                            <span className='info-box__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" stroke="#1a1f27" strokeWidth="2" /><line x1="12" y1="16" x2="12.01" y2="16" stroke="#1a1f27" strokeWidth="2" /></svg>
                            </span>
                            <p>Either a <strong>Resume</strong> or a <strong>Self Description</strong> is required to generate a personalized plan.</p>
                        </div>
                    </div>
                </div>

                {/* Card Footer */}
                <div className='interview-card__footer'>
                    {(formError || error) && <span className='footer-error' role="alert">{formError || error}</span>}
                    <span className='footer-info'>AI-Powered Strategy Generation &bull; Approx 30s</span>
                    <button
                        onClick={handleGenerateReport}
                        disabled={loading}
                        className='generate-btn'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" /></svg>
                        {loading ? "Generating..." : "Generate My Interview Strategy"}
                    </button>
                </div>
            </div>

            {/* Recent Reports List */}
            <section className='recent-reports'>
                <div className='recent-reports__header'>
                    <h2>My Interview Plans</h2>
                    <div className='recent-reports__controls'>
                        <input
                            className='search-input'
                            placeholder='Search by title...'
                            value={search}
                            onChange={(e) => { setPage(1); setSearch(e.target.value) }}
                        />
                        <select value={sortBy} onChange={(e) => { setPage(1); setSortBy(e.target.value) }}>
                            <option value="createdAt">Newest first</option>
                            <option value="matchScore">Highest match score</option>
                            <option value="title">Title (A-Z)</option>
                        </select>
                        {selectedIds.length > 0 && (
                            <button className='button secondary-button' onClick={handleCompareClick}>
                                Compare selected ({selectedIds.length})
                            </button>
                        )}
                    </div>
                </div>

                {reports.length === 0 && !loading && (
                    <p className='empty-state'>No interview plans yet. Generate one above to get started.</p>
                )}

                <ul className='reports-list'>
                    {reports.map(report => (
                        <li key={report._id} className='report-item' onClick={() => navigate(`/interview/${report._id}`)}>
                            <input
                                type='checkbox'
                                className='report-item__checkbox'
                                checked={selectedIds.includes(report._id)}
                                onClick={(e) => toggleSelect(report._id, e)}
                                onChange={() => { }}
                            />
                            <div className='report-item__body'>
                                <h3>{report.title || 'Untitled Position'}{report.isPublic && <span className='shared-badge'> &bull; Shared</span>}</h3>
                                <p className='report-meta'>Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
                                <p className={`match-score ${report.matchScore >= 80 ? 'score--high' : report.matchScore >= 60 ? 'score--mid' : 'score--low'}`}>Match Score: {report.matchScore}%</p>
                            </div>
                            <button
                                className='button danger-button report-item__delete'
                                disabled={deletingId === report._id || actionLoading}
                                onClick={(e) => handleDeleteClick(report._id, e)}
                            >
                                {deletingId === report._id ? "..." : "Delete"}
                            </button>
                        </li>
                    ))}
                </ul>

                {pagination.totalPages > 1 && (
                    <div className='pagination'>
                        <button className='button ghost-button' disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                        <span>Page {pagination.page} of {pagination.totalPages}</span>
                        <button className='button ghost-button' disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
                    </div>
                )}
            </section>

            {/* Page Footer */}
            <footer className='page-footer'>
                <a href='#'>Privacy Policy</a>
                <a href='#'>Terms of Service</a>
                <a href='#'>Help Center</a>
            </footer>
        </div>
    )
}

export default Home
