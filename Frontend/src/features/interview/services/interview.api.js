import { api } from "../../../lib/api"

/**
 * @description Service to generate interview report based on user self description, resume and job description.
 */
export const generateInterviewReport = async ({ jobDescription, selfDescription, resumeFile }) => {

    const formData = new FormData()
    formData.append("jobDescription", jobDescription)
    formData.append("selfDescription", selfDescription)
    if (resumeFile) {
        formData.append("resume", resumeFile)
    }

    const response = await api.post("/api/interview/", formData, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    })

    return response.data

}


/**
 * @description Service to get interview report by interviewId.
 */
export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Service to get all interview reports of logged in user, with search/sort/pagination.
 */
export const getAllInterviewReports = async ({ search = "", sortBy = "createdAt", order = "desc", page = 1, limit = 10 } = {}) => {
    const response = await api.get("/api/interview/", {
        params: { search, sortBy, order, page, limit }
    })

    return response.data
}


/**
 * @description Service to delete an interview report.
 */
export const deleteInterviewReport = async (interviewId) => {
    const response = await api.delete(`/api/interview/report/${interviewId}`)
    return response.data
}


/**
 * @description Service to regenerate a single section of an existing report.
 */
export const regenerateReportSection = async (interviewId, section) => {
    const response = await api.patch(`/api/interview/report/${interviewId}/regenerate`, { section })
    return response.data
}


/**
 * @description Service to mark a practice-mode question reviewed and/or self-rated.
 */
export const updateQuestionProgress = async (interviewId, questionId, { section, reviewed, selfRating }) => {
    const response = await api.patch(`/api/interview/report/${interviewId}/question/${questionId}/progress`, {
        section, reviewed, selfRating
    })
    return response.data
}


/**
 * @description Service to fetch multiple reports at once for comparison.
 */
export const compareInterviewReports = async (ids) => {
    const response = await api.get("/api/interview/compare", {
        params: { ids: ids.join(",") }
    })
    return response.data
}


/**
 * @description Service to toggle public sharing for a report.
 */
export const toggleReportShare = async (interviewId, isPublic) => {
    const response = await api.post(`/api/interview/report/${interviewId}/share`, { isPublic })
    return response.data
}


/**
 * @description Service to fetch a publicly shared report. No auth required.
 */
export const getSharedReport = async (shareToken) => {
    const response = await api.get(`/api/interview/shared/${shareToken}`)
    return response.data
}


/**
 * @description Service to generate resume pdf based on user self description, resume content and job description.
 */
export const generateResumePdf = async ({ interviewReportId }) => {
    const response = await api.post(`/api/interview/resume/pdf/${interviewReportId}`, null, {
        responseType: "blob"
    })

    return response.data
}


/**
 * @description Service to export the full interview report as a PDF.
 */
export const generateReportPdf = async ({ interviewReportId }) => {
    const response = await api.post(`/api/interview/report/${interviewReportId}/pdf`, null, {
        responseType: "blob"
    })

    return response.data
}
