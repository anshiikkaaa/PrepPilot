const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const puppeteer = require("puppeteer")

function toGeminiSchema(zodSchema) {
    const jsonSchema = z.toJSONSchema(zodSchema)
    delete jsonSchema.$schema
    return jsonSchema
}

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})

const AI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"

const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),

    technicalQuestions: z.array(z.object({
        question: z.string(),
        intention: z.string(),
        answer: z.string()
    })),

    behavioralQuestions: z.array(z.object({
        question: z.string(),
        intention: z.string(),
        answer: z.string()
    })),

    skillGaps: z.array(z.object({
        skill: z.string(),
        severity: z.enum([ "low", "medium", "high" ])
    })),

    preparationPlan: z.array(z.object({
        day: z.number(),
        focus: z.string(),
        tasks: z.array(z.string())
    })),

    title: z.string()
})

function fixKeyValueArray(arr, keysPerObject) {
    if (!Array.isArray(arr) || arr.length === 0) return []

    if (typeof arr[ 0 ] === "object") return arr

    const result = []
    let obj = {}

    for (let i = 0; i < arr.length; i += 2) {
        const key = arr[ i ]
        const value = arr[ i + 1 ]

        if (typeof key === "string") {
            obj[ key ] = value
        }

        if (Object.keys(obj).length === keysPerObject) {
            result.push(obj)
            obj = {}
        }
    }

    return result
}

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `Generate STRICT JSON.

Return ONLY JSON. No explanation.

Correct format ONLY:

{
  "matchScore": number,
  "technicalQuestions": [{ "question": "", "intention": "", "answer": "" }],
  "behavioralQuestions": [{ "question": "", "intention": "", "answer": "" }],
  "skillGaps": [{ "skill": "", "severity": "low|medium|high" }],
  "preparationPlan": [{ "day": number, "focus": "", "tasks": [""] }],
  "title": ""
}

Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}
`

    const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(interviewReportSchema),
        }
    })

    let parsed

    try {
        parsed = JSON.parse(response.text)
    } catch (err) {
        console.error("AI JSON parse error:", err)
        const parseError = new Error("Failed to generate interview report. Please try again.")
        parseError.statusCode = 502
        throw parseError
    }

    if (Array.isArray(parsed)) parsed = parsed[ 0 ] || {}
    parsed = parsed.interviewReport || parsed.report || parsed

    const preparationPlan = fixKeyValueArray(parsed.preparationPlan, 3).map((p, i) => ({
        day: Number(p.day) || i + 1,
        focus: p.focus || "General",
        tasks: Array.isArray(p.tasks)
            ? p.tasks
            : [ p.tasks || "Task not specified" ]
    }))

    const result = {
        matchScore: typeof parsed.matchScore === "string"
            ? parseInt(parsed.matchScore, 10)
            : parsed.matchScore || 0,

        technicalQuestions: fixKeyValueArray(parsed.technicalQuestions, 3),
        behavioralQuestions: fixKeyValueArray(parsed.behavioralQuestions, 3),
        skillGaps: fixKeyValueArray(parsed.skillGaps, 2),
        preparationPlan,
        title: parsed.title || "Interview Report"
    }

    if (result.technicalQuestions.length === 0 && result.behavioralQuestions.length === 0) {
        console.error("AI returned no questions. Raw response (truncated):", String(response.text).slice(0, 1500))
        const emptyError = new Error("The AI didn't return usable interview content. Please try again.")
        emptyError.statusCode = 502
        throw emptyError
    }

    return result
}

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        args: [ "--no-sandbox", "--disable-setuid-sandbox" ]
    })
    const page = await browser.newPage()

    try {
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })

        const pdfBuffer = await page.pdf({
            format: "A4",
            margin: {
                top: "20mm",
                bottom: "20mm",
                left: "15mm",
                right: "15mm"
            }
        })

        return pdfBuffer
    } finally {
        await browser.close()
    }
}

function autoLinkifyHtml(html) {
    const parts = html.split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/gis)

    const urlPattern = /((https?:\/\/)?(www\.)?(github\.com|linkedin\.com)\/[^\s<]+)|(https?:\/\/[^\s<]+)/gi
    const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g

    return parts.map((part) => {
        if (part.startsWith("<")) return part 

        let result = part.replace(urlPattern, (match) => {
            const href = /^https?:\/\//i.test(match) ? match : `https://${match}`
            return `<a href="${href}" target="_blank" rel="noopener noreferrer">${match}</a>`
        })

        result = result.replace(emailPattern, (match) => {
            return `<a href="mailto:${match}">${match}</a>`
        })

        return result
    }).join("")
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string()
    })

    const prompt = `Generate a professional, ATS-friendly resume for this candidate, tailored to the job description below.

CONTACT INFO - VERY IMPORTANT:
- Carefully scan the Resume and Self Description text for any contact details: email address, phone number, location, LinkedIn URL, GitHub URL, and any portfolio/personal website URL.
- Include ALL of these in a header/contact section at the top of the resume, exactly as found (don't invent ones that aren't present).
- Every link MUST be a real clickable HTML anchor tag, e.g. <a href="https://linkedin.com/in/username">linkedin.com/in/username</a> and <a href="https://github.com/username">github.com/username</a>. Never output a link as plain, non-linked text.
- If a URL is missing "https://", add it in the href attribute (but you may keep the visible text without the protocol for a cleaner look).
- Email addresses should be linked as <a href="mailto:email@example.com">email@example.com</a>.

Return ONLY JSON:
{ "html": "<valid, self-contained HTML with inline styles>" }

Details:
Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}
`

    const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(resumePdfSchema),
        }
    })

    let parsed

    try {
        parsed = JSON.parse(response.text)
    } catch (err) {
        console.error("AI JSON parse error:", err)
        return null
    }

    if (!parsed.html) return null

    const html = autoLinkifyHtml(parsed.html)

    return generatePdfFromHtml(html)
}

const SECTION_PROMPTS = {
    technicalQuestions: `Return ONLY JSON: { "technicalQuestions": [{ "question": "", "intention": "", "answer": "" }] }`,
    behavioralQuestions: `Return ONLY JSON: { "behavioralQuestions": [{ "question": "", "intention": "", "answer": "" }] }`,
    skillGaps: `Return ONLY JSON: { "skillGaps": [{ "skill": "", "severity": "low|medium|high" }] }`,
    preparationPlan: `Return ONLY JSON: { "preparationPlan": [{ "day": number, "focus": "", "tasks": [""] }] }`
}

async function regenerateReportSection({ resume, selfDescription, jobDescription, section }) {

    if (!SECTION_PROMPTS[ section ]) {
        const err = new Error("Unknown report section.")
        err.statusCode = 400
        throw err
    }

    const prompt = `Generate STRICT JSON for ONLY this section of an interview prep report. No explanation, no other fields.

${SECTION_PROMPTS[ section ]}

Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}
`

    const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: { responseMimeType: "application/json" }
    })

    let parsed

    try {
        parsed = JSON.parse(response.text)
    } catch (err) {
        console.error("AI JSON parse error:", err)
        const parseError = new Error("Failed to regenerate this section. Please try again.")
        parseError.statusCode = 502
        throw parseError
    }

    const raw = parsed[ section ]

    if (section === "preparationPlan") {
        const preparationPlan = fixKeyValueArray(raw, 3).map((p, i) => ({
            day: Number(p.day) || i + 1,
            focus: p.focus || "General",
            tasks: Array.isArray(p.tasks) ? p.tasks : [ p.tasks || "Task not specified" ]
        }))
        return { preparationPlan }
    }

    if (section === "skillGaps") {
        return { skillGaps: fixKeyValueArray(raw, 2) }
    }

    return { [ section ]: fixKeyValueArray(raw, 3) }
}

function escapeHtml(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
}

async function generateFullReportPdf(report) {
    const html = `
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; color: #222; padding: 20px; }
        h1 { font-size: 22px; }
        h2 { font-size: 16px; margin-top: 24px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
        .question { margin-bottom: 14px; }
        .question .q { font-weight: bold; }
        .question .intention { color: #666; font-size: 12px; }
        .skill { display: inline-block; margin: 4px 8px 4px 0; padding: 4px 8px; border-radius: 4px; background: #f0f0f0; font-size: 12px; }
        .day { margin-bottom: 10px; }
        .score { font-size: 32px; font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(report.title)}</h1>
      <div class="score">Match Score: ${report.matchScore ?? "N/A"}/100</div>

      <h2>Technical Questions</h2>
      ${(report.technicalQuestions || []).map(q => `
        <div class="question">
          <div class="q">${escapeHtml(q.question)}</div>
          <div class="intention">Why: ${escapeHtml(q.intention)}</div>
          <div>${escapeHtml(q.answer)}</div>
        </div>
      `).join("")}

      <h2>Behavioral Questions</h2>
      ${(report.behavioralQuestions || []).map(q => `
        <div class="question">
          <div class="q">${escapeHtml(q.question)}</div>
          <div class="intention">Why: ${escapeHtml(q.intention)}</div>
          <div>${escapeHtml(q.answer)}</div>
        </div>
      `).join("")}

      <h2>Skill Gaps</h2>
      ${(report.skillGaps || []).map(s => `<span class="skill">${escapeHtml(s.skill)} (${escapeHtml(s.severity)})</span>`).join("")}

      <h2>Preparation Plan</h2>
      ${(report.preparationPlan || []).map(p => `
        <div class="day">
          <strong>Day ${p.day}: ${escapeHtml(p.focus)}</strong>
          <ul>${(p.tasks || []).map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
        </div>
      `).join("")}
    </body>
    </html>
    `

    return generatePdfFromHtml(autoLinkifyHtml(html))
}

module.exports = { generateInterviewReport, generateResumePdf, regenerateReportSection, generateFullReportPdf }
