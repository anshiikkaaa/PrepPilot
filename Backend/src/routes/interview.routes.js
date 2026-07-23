const express = require("express")
const interviewController = require("../controllers/interview.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const upload = require("../middlewares/file.middleware")
const { reportGenerationLimiter } = require("../middlewares/rateLimit.middleware")

const interviewRouter = express.Router()

interviewRouter.use((req, res, next) => {
    if (req.path.startsWith("/shared/")) return next()
    return authMiddleware.authUser(req, res, next)
})


/**
 * @route POST /api/interview/
 * @description generate an interview report from resume/self description + job description
 * @access private
 */
interviewRouter.post("/", reportGenerationLimiter, upload.single("resume"), interviewController.generateInterViewReportController)


/**
 * @route GET /api/interview/
 * @description get all interview reports for the logged in user (search, sort, paginate via query params)
 * @access private
 */
interviewRouter.get("/", interviewController.getAllInterviewReportsController)


/**
 * @route GET /api/interview/compare
 * @description fetch multiple reports at once for side-by-side comparison (?ids=a,b,c)
 * @access private
 */
interviewRouter.get("/compare", interviewController.compareInterviewReportsController)


/**
 * @route GET /api/interview/shared/:shareToken
 * @description fetch a publicly shared report - no auth required
 * @access public
 */
interviewRouter.get("/shared/:shareToken", interviewController.getSharedReportController)


/**
 * @route GET /api/interview/report/:interviewId
 * @description get a single interview report by id
 * @access private
 */
interviewRouter.get("/report/:interviewId", interviewController.getInterviewReportByIdController)


/**
 * @route DELETE /api/interview/report/:interviewId
 * @description delete an interview report
 * @access private
 */
interviewRouter.delete("/report/:interviewId", interviewController.deleteInterviewReportController)


/**
 * @route PATCH /api/interview/report/:interviewId/regenerate
 * @description regenerate a single section of a report ({ section: "technicalQuestions" | "behavioralQuestions" | "skillGaps" | "preparationPlan" })
 * @access private
 */
interviewRouter.patch("/report/:interviewId/regenerate", reportGenerationLimiter, interviewController.regenerateReportSectionController)


/**
 * @route PATCH /api/interview/report/:interviewId/question/:questionId/progress
 * @description mark a practice-mode question reviewed and/or self-rated
 * @access private
 */
interviewRouter.patch("/report/:interviewId/question/:questionId/progress", interviewController.updateQuestionProgressController)


/**
 * @route POST /api/interview/report/:interviewId/share
 * @description toggle public sharing for a report ({ isPublic: boolean })
 * @access private
 */
interviewRouter.post("/report/:interviewId/share", interviewController.toggleShareController)


/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description generate resume pdf on the basis of an existing interview report's self description, resume content and job description.
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId", interviewController.generateResumePdfController)


/**
 * @route POST /api/interview/report/:interviewReportId/pdf
 * @description export the full interview report (questions, skill gaps, prep plan) as a PDF
 * @access private
 */
interviewRouter.post("/report/:interviewReportId/pdf", interviewController.generateReportPdfController)


module.exports = interviewRouter
