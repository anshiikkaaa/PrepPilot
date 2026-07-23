import React, { useEffect, useState } from 'react'
import '../style/interview.scss'
import '../style/compare.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useSearchParams, Link } from 'react-router'

const CompareReports = () => {
    const [ searchParams ] = useSearchParams()
    const { compareReports, loading } = useInterview()
    const [ reportsToCompare, setReportsToCompare ] = useState([])

    const ids = (searchParams.get('ids') || '').split(',').filter(Boolean)

    useEffect(() => {
        if (ids.length === 0) return
        compareReports(ids).then(setReportsToCompare)
    }, [ searchParams.get('ids') ])

    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>Loading reports to compare...</h1>
            </main>
        )
    }

    if (ids.length < 2) {
        return (
            <main className='loading-screen'>
                <h1>Select at least 2 reports from your dashboard to compare.</h1>
                <Link to={"/"}>&larr; Back to dashboard</Link>
            </main>
        )
    }

    return (
        <div className='compare-page'>
            <div className='compare-page__header'>
                <Link to={"/"}>&larr; Back to dashboard</Link>
                <h1>Comparing {reportsToCompare.length} Reports</h1>
            </div>

            <div className='compare-grid'>
                {reportsToCompare.map((report) => (
                    <div key={report._id} className='compare-card'>
                        <h2>{report.title}</h2>
                        <div className='compare-card__score'>{report.matchScore}% match</div>

                        <div className='compare-card__section'>
                            <h3>Skill Gaps</h3>
                            <div className='compare-card__tags'>
                                {report.skillGaps.map((gap, i) => (
                                    <span key={i} className={`skill-tag skill-tag--${gap.severity}`}>{gap.skill}</span>
                                ))}
                            </div>
                        </div>

                        <div className='compare-card__section'>
                            <h3>Prep Plan</h3>
                            <p>{report.preparationPlan.length}-day plan</p>
                        </div>

                        <div className='compare-card__section'>
                            <h3>Questions</h3>
                            <p>{report.technicalQuestions.length} technical &bull; {report.behavioralQuestions.length} behavioral</p>
                        </div>

                        <Link className='button primary-button' to={`/interview/${report._id}`}>View full report</Link>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default CompareReports
