import React, { useEffect, useState } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useParams, Link } from 'react-router'

const SharedReport = () => {
    const { shareToken } = useParams()
    const { fetchSharedReport, loading, error } = useInterview()
    const [ report, setReport ] = useState(null)

    useEffect(() => {
        fetchSharedReport(shareToken).then(setReport)
    }, [ shareToken ])

    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>Loading shared report...</h1>
            </main>
        )
    }

    if (!report) {
        return (
            <main className='loading-screen'>
                <h1>{error || "This shared report doesn't exist or is no longer public."}</h1>
            </main>
        )
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'

    return (
        <div className='interview-page'>
            <main className='interview-content' style={{ maxWidth: 800, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                    Shared read-only view &bull; <Link to="/" style={{ color: 'var(--accent)' }}>Go to PrepPilot</Link>
                </p>

                <h1>{report.title}</h1>
                <p className={`match-score ${scoreColor}`} style={{ margin: '1rem 0' }}>Match Score: {report.matchScore}%</p>

                <section>
                    <div className='content-header'>
                        <h2>Technical Questions</h2>
                    </div>
                    <div className='q-list'>
                        {report.technicalQuestions.map((q, i) => (
                            <div key={i} className='q-card'>
                                <div className='q-card__header'>
                                    <span className='q-card__index'>Q{i + 1}</span>
                                    <p className='q-card__question'>{q.question}</p>
                                </div>
                                <div className='q-card__body'>
                                    <div className='q-card__section'>
                                        <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                                        <p>{q.answer}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section style={{ marginTop: '2rem' }}>
                    <div className='content-header'>
                        <h2>Skill Gaps</h2>
                    </div>
                    <div className='skill-gaps__list'>
                        {report.skillGaps.map((gap, i) => (
                            <span key={i} className={`skill-tag skill-tag--${gap.severity}`}>{gap.skill}</span>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    )
}

export default SharedReport
