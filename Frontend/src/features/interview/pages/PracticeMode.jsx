import React, { useMemo, useState } from 'react'
import '../style/interview.scss'
import '../style/practice.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useParams, Link } from 'react-router'

const PracticeMode = () => {
    const { report, loading, markQuestionProgress } = useInterview()
    const { interviewId } = useParams()
    const [ index, setIndex ] = useState(0)
    const [ showAnswer, setShowAnswer ] = useState(false)

    const allQuestions = useMemo(() => {
        if (!report) return []
        return [
            ...(report.technicalQuestions || []).map((q) => ({ ...q, section: 'technicalQuestions', type: 'Technical' })),
            ...(report.behavioralQuestions || []).map((q) => ({ ...q, section: 'behavioralQuestions', type: 'Behavioral' }))
        ]
    }, [ report ])

    if (loading || !report) {
        return (
            <main className='loading-screen'>
                <h1>Loading practice session...</h1>
            </main>
        )
    }

    if (allQuestions.length === 0) {
        return (
            <main className='loading-screen'>
                <h1>No questions available to practice yet.</h1>
                <Link to={`/interview/${interviewId}`}>&larr; Back to report</Link>
            </main>
        )
    }

    const current = allQuestions[ index ]
    const reviewedCount = allQuestions.filter((q) => q.reviewed).length

    const goTo = (newIndex) => {
        setShowAnswer(false)
        setIndex(Math.max(0, Math.min(allQuestions.length - 1, newIndex)))
    }

    const handleMarkReviewed = async () => {
        await markQuestionProgress(interviewId, current._id, { section: current.section, reviewed: true })
    }

    const handleRate = async (rating) => {
        await markQuestionProgress(interviewId, current._id, { section: current.section, reviewed: true, selfRating: rating })
    }

    return (
        <div className='interview-page'>
            <main className='practice-mode'>
                <div className='practice-mode__topbar'>
                    <Link to={`/interview/${interviewId}`}>&larr; Back to report</Link>
                    <span>{reviewedCount} / {allQuestions.length} reviewed</span>
                </div>

                <div className='practice-mode__progress-bar'>
                    <div className='practice-mode__progress-fill' style={{ width: `${((index + 1) / allQuestions.length) * 100}%` }} />
                </div>

                <div className='practice-mode__card'>
                    <span className='practice-mode__type'>{current.type} &bull; Question {index + 1} of {allQuestions.length}</span>
                    <h2>{current.question}</h2>

                    {!showAnswer ? (
                        <button className='button primary-button' onClick={() => setShowAnswer(true)}>
                            Reveal model answer
                        </button>
                    ) : (
                        <div className='practice-mode__answer'>
                            <p><strong>Why this is asked:</strong> {current.intention}</p>
                            <p><strong>Model answer:</strong> {current.answer}</p>
                        </div>
                    )}

                    <div className='practice-mode__rating'>
                        <span>How well did you know this?</span>
                        <div className='practice-mode__stars'>
                            {[ 1, 2, 3, 4, 5 ].map((star) => (
                                <button
                                    key={star}
                                    className={`practice-mode__star ${current.selfRating >= star ? 'practice-mode__star--filled' : ''}`}
                                    onClick={() => handleRate(star)}
                                    aria-label={`Rate ${star} out of 5`}
                                >
                                    ★
                                </button>
                            ))}
                        </div>
                        {!current.reviewed && (
                            <button className='button ghost-button' onClick={handleMarkReviewed}>Mark reviewed without rating</button>
                        )}
                    </div>
                </div>

                <div className='practice-mode__nav'>
                    <button className='button secondary-button' disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</button>
                    <button className='button primary-button' disabled={index === allQuestions.length - 1} onClick={() => goTo(index + 1)}>Next</button>
                </div>
            </main>
        </div>
    )
}

export default PracticeMode
