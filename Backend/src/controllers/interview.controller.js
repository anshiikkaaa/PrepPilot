const crypto = require("crypto")
const {
    generateInterviewReport,
    generateResumePdf,
    regenerateReportSection,
    generateFullReportPdf
} = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")

const REGENERATABLE_SECTIONS = [ "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan" ]

/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {

    const { selfDescription, jobDescription } = req.body

    if (!jobDescription || !jobDescription.trim()) {
        return res.status(400).json({
            message: "Job description is required."
        })
    }

    if (!req.file && (!selfDescription || !selfDescription.trim())) {
        return res.status(400).json({
            message: "Please provide either a resume or a self description."
        })
    }

    let resumeText = ""

    if (req.file) {
        const { PDFParse } = await import("pdf-parse")
        const parser = new PDFParse({ data: Uint8Array.from(req.file.buffer) })

        try {
            const parsed = await parser.getText()
            resumeText = parsed.text
        } catch (err) {
            return res.status(400).json({
                message: "Could not read the uploaded resume. Please upload a valid PDF file."
            })
        } finally {
            await parser.destroy()
        }
    }

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeText,
        selfDescription,
        jobDescription,
        ...interViewReportByAi
    })

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    })

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/**
 * @description Controller to get all interview reports of logged in user.
 * Supports search (by title), sorting, and pagination via query params:
 * ?search=&sortBy=createdAt|matchScore&order=asc|desc&page=&limit=
 */
async function getAllInterviewReportsController(req, res) {
    const { search = "", sortBy = "createdAt", order = "desc" } = req.query

    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))

    const allowedSortFields = [ "createdAt", "matchScore", "title" ]
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt"
    const sortOrder = order === "asc" ? 1 : -1

    const filter = { user: req.user.id }

    if (search.trim()) {
        filter.title = { $regex: search.trim(), $options: "i" }
    }

    const projection = "-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan"

    const [ interviewReports, total ] = await Promise.all([
        interviewReportModel
            .find(filter)
            .select(projection)
            .sort({ [ sortField ]: sortOrder })
            .skip((page - 1) * limit)
            .limit(limit),
        interviewReportModel.countDocuments(filter)
    ])

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    })
}


/**
 * @description Controller to delete an interview report.
 */
async function deleteInterviewReportController(req, res) {
    const { interviewId } = req.params

    const deleted = await interviewReportModel.findOneAndDelete({ _id: interviewId, user: req.user.id })

    if (!deleted) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    res.status(200).json({ message: "Interview report deleted successfully." })
}


/**
 * @description Controller to regenerate a single section of an existing report.
 */
async function regenerateReportSectionController(req, res) {
    const { interviewId } = req.params
    const { section } = req.body

    if (!REGENERATABLE_SECTIONS.includes(section)) {
        return res.status(400).json({
            message: `section must be one of: ${REGENERATABLE_SECTIONS.join(", ")}`
        })
    }

    const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const regenerated = await regenerateReportSection({
        resume: report.resume,
        selfDescription: report.selfDescription,
        jobDescription: report.jobDescription,
        section
    })

    report[ section ] = regenerated[ section ]
    await report.save()

    res.status(200).json({
        message: "Section regenerated successfully.",
        interviewReport: report
    })
}


/**
 * @description Controller to mark a practice-mode question as reviewed and/or self-rated.
 */
async function updateQuestionProgressController(req, res) {
    const { interviewId, questionId } = req.params
    const { section, reviewed, selfRating } = req.body

    if ([ "technicalQuestions", "behavioralQuestions" ].indexOf(section) === -1) {
        return res.status(400).json({ message: "section must be technicalQuestions or behavioralQuestions" })
    }

    const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const question = report[ section ].id(questionId)

    if (!question) {
        return res.status(404).json({ message: "Question not found." })
    }

    if (reviewed !== undefined) question.reviewed = !!reviewed
    if (selfRating !== undefined) question.selfRating = selfRating

    await report.save()

    res.status(200).json({ message: "Progress updated.", interviewReport: report })
}


/**
 * @description Controller to fetch two or more reports side by side for comparison.
 * ?ids=id1,id2,id3
 */
async function compareInterviewReportsController(req, res) {
    const { ids } = req.query

    if (!ids) {
        return res.status(400).json({ message: "Please provide ids as a comma-separated query param." })
    }

    const idList = ids.split(",").map(id => id.trim()).filter(Boolean).slice(0, 5)

    const reports = await interviewReportModel.find({ _id: { $in: idList }, user: req.user.id })

    res.status(200).json({
        message: "Reports fetched successfully.",
        interviewReports: reports
    })
}


/**
 * @description Controller to toggle public sharing for a report, generating a share token on first enable.
 */
async function toggleShareController(req, res) {
    const { interviewId } = req.params
    const { isPublic } = req.body

    const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    report.isPublic = !!isPublic

    if (report.isPublic && !report.shareToken) {
        report.shareToken = crypto.randomBytes(16).toString("hex")
    }

    await report.save()

    res.status(200).json({
        message: report.isPublic ? "Report sharing enabled." : "Report sharing disabled.",
        isPublic: report.isPublic,
        shareToken: report.isPublic ? report.shareToken : null
    })
}


/**
 * @description Controller to fetch a publicly shared report by its share token. No auth required.
 */
async function getSharedReportController(req, res) {
    const { shareToken } = req.params

    const report = await interviewReportModel.findOne({ shareToken, isPublic: true })
        .select("-resume -selfDescription -user -shareToken")

    if (!report) {
        return res.status(404).json({ message: "This shared report doesn't exist or is no longer public." })
    }

    res.status(200).json({
        message: "Shared report fetched successfully.",
        interviewReport: report
    })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    if (!pdfBuffer) {
        return res.status(502).json({
            message: "Failed to generate resume PDF. Please try again."
        })
    }

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}


/**
 * @description Controller to export the full interview report (questions, skill gaps, prep plan) as a PDF.
 */
async function generateReportPdfController(req, res) {
    const { interviewReportId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const pdfBuffer = await generateFullReportPdf(interviewReport)

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=interview_report_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}

module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    deleteInterviewReportController,
    regenerateReportSectionController,
    updateQuestionProgressController,
    compareInterviewReportsController,
    toggleShareController,
    getSharedReportController,
    generateResumePdfController,
    generateReportPdfController
}
