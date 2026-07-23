import {
    getAllInterviewReports, generateInterviewReport, getInterviewReportById,
    generateResumePdf, deleteInterviewReport, regenerateReportSection,
    updateQuestionProgress, compareInterviewReports, toggleReportShare,
    getSharedReport, generateReportPdf
} from "../services/interview.api"
import { useContext, useEffect, useState } from "react"
import { InterviewContext } from "../interview.context"
import { useParams } from "react-router"

function getErrorMessage(err, fallback) {
    return err?.response?.data?.message || fallback
}

function downloadBlob(blob, filename) {
    const url = window.URL.createObjectURL(new Blob([ blob ], { type: "application/pdf" }))
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
}

export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const {
        loading, setLoading, report, setReport, reports, setReports,
        pagination, setPagination, usage, setUsage
    } = context

    const [ error, setError ] = useState(null)
    const [ pdfDownloading, setPdfDownloading ] = useState(false)
    const [ actionLoading, setActionLoading ] = useState(false)

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError(null)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            if (response.usage) setUsage(response.usage)
            return response.interviewReport
        } catch (err) {
            setError(getErrorMessage(err, "Failed to generate your interview report. Please try again."))
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReportById = async (id) => {
        setLoading(true)
        setError(null)
        try {
            const response = await getInterviewReportById(id)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load this interview report."))
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReports = async (params = {}) => {
        setLoading(true)
        setError(null)
        try {
            const response = await getAllInterviewReports(params)
            setReports(response.interviewReports)
            if (response.pagination) setPagination(response.pagination)
            return response.interviewReports
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load your interview reports."))
            return []
        } finally {
            setLoading(false)
        }
    }

    const deleteReport = async (id) => {
        setActionLoading(true)
        try {
            await deleteInterviewReport(id)
            setReports((prev) => prev.filter((r) => r._id !== id))
            return true
        } catch (err) {
            setError(getErrorMessage(err, "Failed to delete this report."))
            return false
        } finally {
            setActionLoading(false)
        }
    }

    const regenerateSection = async (id, section) => {
        setActionLoading(true)
        try {
            const response = await regenerateReportSection(id, section)
            setReport(response.interviewReport)
            return true
        } catch (err) {
            setError(getErrorMessage(err, "Failed to regenerate this section."))
            return false
        } finally {
            setActionLoading(false)
        }
    }

    const markQuestionProgress = async (id, questionId, payload) => {
        try {
            const response = await updateQuestionProgress(id, questionId, payload)
            setReport(response.interviewReport)
            return true
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update progress."))
            return false
        }
    }

    const compareReports = async (ids) => {
        setLoading(true)
        try {
            const response = await compareInterviewReports(ids)
            return response.interviewReports
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load reports for comparison."))
            return []
        } finally {
            setLoading(false)
        }
    }

    const toggleShare = async (id, isPublic) => {
        try {
            const response = await toggleReportShare(id, isPublic)
            setReport((prev) => prev ? { ...prev, isPublic: response.isPublic, shareToken: response.shareToken } : prev)
            return response
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update sharing settings."))
            return null
        }
    }

    const fetchSharedReport = async (shareToken) => {
        setLoading(true)
        setError(null)
        try {
            const response = await getSharedReport(shareToken)
            return response.interviewReport
        } catch (err) {
            setError(getErrorMessage(err, "This shared report doesn't exist or is no longer public."))
            return null
        } finally {
            setLoading(false)
        }
    }

    const getResumePdf = async (interviewReportId) => {
        setPdfDownloading(true)
        setError(null)
        try {
            const pdfBlob = await generateResumePdf({ interviewReportId })
            downloadBlob(pdfBlob, `resume_${interviewReportId}.pdf`)
        } catch (err) {
            setError(getErrorMessage(err, "Failed to generate resume PDF. Please try again."))
        } finally {
            setPdfDownloading(false)
        }
    }

    const getReportPdf = async (interviewReportId) => {
        setPdfDownloading(true)
        setError(null)
        try {
            const pdfBlob = await generateReportPdf({ interviewReportId })
            downloadBlob(pdfBlob, `interview_report_${interviewReportId}.pdf`)
        } catch (err) {
            setError(getErrorMessage(err, "Failed to generate report PDF. Please try again."))
        } finally {
            setPdfDownloading(false)
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        }
    }, [ interviewId ])

    return {
        loading, error, pdfDownloading, actionLoading,
        report, reports, pagination, usage,
        generateReport, getReportById, getReports, deleteReport,
        regenerateSection, markQuestionProgress, compareReports,
        toggleShare, fetchSharedReport,
        getResumePdf, getReportPdf
    }

}
