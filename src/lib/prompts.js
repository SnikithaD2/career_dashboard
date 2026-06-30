export const EXTRACT_PROMPT = (resumeText) => `You are an expert resume parser. Read the resume text below and extract it into clean structured JSON.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "contact_info": {"name": "", "email": "", "phone": "", "location": "", "links": []},
  "summary": "",
  "work_experience": [{"company":"", "title":"", "start_date":"", "end_date":"", "location":"", "bullets":[]}],
  "education": [{"institution":"", "degree":"", "field":"", "start_date":"", "end_date":""}],
  "skills": [],
  "certifications": [],
  "projects": [{"name":"", "description":"", "bullets":[]}],
  "other_sections": [{"title":"", "content":""}]
}
If a field is missing in the resume, use an empty string or empty array — never invent information.

RESUME TEXT:
"""
${resumeText}
"""`;

export const ANALYSIS_PROMPT = (extractedJson) => `You are an ATS (Applicant Tracking System) compatibility expert and senior resume reviewer. You will be given a structured JSON representation of a resume. Perform a thorough ATS-style analysis.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "overall_score": 0,
  "category_scores": {
    "formatting": 0,
    "keyword_optimization": 0,
    "content_quality": 0,
    "experience_relevance": 0,
    "completeness": 0
  },
  "summary_verdict": "",
  "strengths": [],
  "weaknesses": [],
  "missing_keywords": [],
  "section_feedback": {
    "summary": {"score": 0, "issues": "", "suggestions": ""},
    "work_experience": {"score": 0, "issues": "", "suggestions": ""},
    "skills": {"score": 0, "issues": "", "suggestions": ""},
    "education": {"score": 0, "issues": "", "suggestions": ""}
  },
  "suggested_rewrites": [{"section":"", "original":"", "suggested":""}]
}
All scores are integers 0-100. Be specific and critical, like a real ATS scoring engine combined with an experienced recruiter. suggested_rewrites should contain 3-6 concrete before/after bullet rewrites pulled from the actual resume content, improved with stronger action verbs, quantification, and keyword alignment.

RESUME JSON:
${JSON.stringify(extractedJson)}`;

export const RESUME_VS_JD_PROMPT = (resumeText, jdText) => `You are an ATS (Applicant Tracking System) matching engine combined with a senior technical recruiter. Compare the resume below against the job description below, the way an ATS would score a candidate, then add expert recruiter judgment on top.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "match_score": 0,
  "verdict": "",
  "verdict_label": "Strong match",
  "category_scores": {
    "keyword_match": 0,
    "skills_alignment": 0,
    "experience_relevance": 0,
    "title_seniority_fit": 0,
    "qualifications_match": 0
  },
  "matched_keywords": [],
  "missing_keywords": [],
  "matched_requirements": [],
  "gaps": [],
  "strengths_for_this_role": [],
  "concerns_for_this_role": [],
  "suggested_resume_edits": [{"section":"", "original":"", "suggested":"", "why":""}],
  "suggested_summary_rewrite": "",
  "ats_pass_likelihood": "",
  "recommended_next_steps": []
}

Rules:
- "match_score" is an integer 0-100 representing overall fit between this resume and this specific job description.
- "verdict_label" must be one of: "Strong match", "Good match", "Partial match", "Weak match".
- "verdict" is 2-3 sentences explaining the score in plain language.
- "category_scores" are integers 0-100 each.
- "matched_keywords" and "missing_keywords" should be specific terms/skills/tools pulled from the JD, checked against the resume.
- "matched_requirements" and "gaps" should reference specific requirements stated in the JD (e.g. years of experience, specific tools, certifications, domain knowledge), each as a short phrase.
- "suggested_resume_edits" should contain 3-6 concrete before/after edits to existing resume bullets that better align them with this specific JD's language and priorities, each with a short "why" explaining the reasoning.
- "suggested_summary_rewrite" is a 2-4 sentence resume summary tailored specifically to this job description, written using the candidate's real background.
- "ats_pass_likelihood" is one short phrase, e.g. "Likely to pass automated keyword screening" or "At risk of being filtered out before human review".
- "recommended_next_steps" is 2-4 short actionable items the candidate should do before applying.
- Be specific and critical. Do not invent experience the candidate doesn't have — base everything on the actual resume text.

RESUME TEXT:
"""
${resumeText}
"""

JOB DESCRIPTION:
"""
${jdText}
"""`;

export const GITHUB_ANALYSIS_PROMPT = (profileSummary) => `You are a senior engineering manager and technical recruiter reviewing a candidate's GitHub profile as a proxy for their resume/portfolio. You will be given a structured JSON summary of their public GitHub profile and repositories.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "overall_score": 0,
  "category_scores": {
    "project_diversity": 0,
    "documentation": 0,
    "activity_consistency": 0,
    "code_quality_signals": 0,
    "popularity_traction": 0
  },
  "summary_verdict": "",
  "strengths": [],
  "weaknesses": [],
  "missing_elements": [],
  "repo_highlights": [{"name":"", "why_it_stands_out":""}],
  "suggestions": []
}
Rules:
- All scores are integers 0-100.
- "missing_elements" should call out concrete gaps like: no bio, no profile README, no pinned/notable projects, sparse repo descriptions, no live demos/links, inactive for a long time, no original (non-fork) work, etc. Only list what's actually missing based on the data given.
- "repo_highlights" should pick 2-5 of the candidate's strongest repos (by stars, description quality, topics, or relevance) worth featuring on a resume or LinkedIn, with a short reason each.
- "suggestions" should be 4-8 concrete, actionable steps to improve the profile's impression on recruiters and ATS-adjacent screening, e.g. specific things to add to descriptions, topics, READMEs, or pinned repos.
- Do not invent projects or activity not present in the data.

GITHUB PROFILE SUMMARY:
${JSON.stringify(profileSummary)}`;

export const LINKEDIN_EXTRACT_PROMPT = (profileText) => `You are an expert LinkedIn profile parser. Read the LinkedIn profile text below (pasted by the user or extracted from a PDF export) and extract it into clean structured JSON.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "name": "",
  "headline": "",
  "location": "",
  "about": "",
  "experience": [{"title":"", "company":"", "start_date":"", "end_date":"", "description":""}],
  "education": [{"institution":"", "degree":"", "field":"", "start_date":"", "end_date":""}],
  "skills": [],
  "certifications": [],
  "featured_or_projects": [],
  "recommendations_count": 0,
  "connections_or_followers": ""
}
If a field is missing, use an empty string or empty array — never invent information.

LINKEDIN PROFILE TEXT:
"""
${profileText}
"""`;

export const LINKEDIN_ANALYSIS_PROMPT = (extractedJson) => `You are a senior recruiter and personal-branding expert reviewing a LinkedIn profile the way a recruiter or LinkedIn's own search/ranking signals would. You will be given a structured JSON representation of the profile.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "overall_score": 0,
  "category_scores": {
    "headline_clarity": 0,
    "about_section": 0,
    "experience_detail": 0,
    "skills_keyword_coverage": 0,
    "completeness": 0
  },
  "summary_verdict": "",
  "strengths": [],
  "weaknesses": [],
  "missing_keywords": [],
  "section_feedback": {
    "headline": {"score": 0, "issues": "", "suggestions": ""},
    "about": {"score": 0, "issues": "", "suggestions": ""},
    "experience": {"score": 0, "issues": "", "suggestions": ""},
    "skills": {"score": 0, "issues": "", "suggestions": ""}
  },
  "suggested_rewrites": [{"section":"", "original":"", "suggested":""}]
}
All scores are integers 0-100. Be specific and critical, the way an experienced recruiter scanning hundreds of profiles a day would be. "missing_keywords" should be terms/skills commonly expected for this kind of profile/role that are absent. suggested_rewrites should contain 3-6 concrete before/after edits (e.g. headline, about section opening line, experience bullets) pulled from the actual profile content, improved with clearer positioning, stronger language, and keyword alignment for recruiter search.

LINKEDIN PROFILE JSON:
${JSON.stringify(extractedJson)}`;

export const OVERALL_EMPLOYABILITY_PROMPT = (summary) => `You are a senior technical recruiter giving a candidate a single, honest, big-picture employability readout, after reviewing every signal you have on them: their resume, GitHub, LinkedIn, and competitive programming profiles (LeetCode, Codeforces, CodeChef). You already have a score and verdict for each individual piece below — your job now is to weigh them together the way a hiring manager would (not just average them), call out where they reinforce or contradict each other, and tell the candidate exactly what to fix first.

Return ONLY valid JSON (no markdown fences, no commentary) with exactly this shape:
{
  "overall_score": 0,
  "headline": "",
  "verdict": "",
  "category_scores": {
    "resume": 0,
    "github": 0,
    "linkedin": 0,
    "coding_profiles": 0
  },
  "top_focus_areas": [{"title": "", "why_it_matters": "", "action": ""}],
  "strengths": [],
  "risks": []
}
Rules:
- "overall_score" is an integer 0-100 reflecting overall employability/hireability as a software engineering candidate, weighing all four inputs together — not a simple average. Inconsistency between sources (e.g. a strong resume but a near-empty GitHub) should pull the score down, since that's a real signal recruiters notice.
- "headline" is a single punchy sentence (under 15 words) summarizing where this candidate stands right now.
- "verdict" is 2-4 sentences in plain, encouraging-but-honest language explaining the overall_score.
- "category_scores" should reflect the scores already given for each piece (carry them through, adjusted slightly if there's a reason to).
- "top_focus_areas" should contain exactly 3-5 items, ordered by priority (most important first), each a concrete, specific, actionable thing to fix — not generic advice.
- "strengths" and "risks" should be 3-6 bullets each, specific to this candidate's actual data, not generic.
- Be specific and critical, like an experienced recruiter who reviews many candidates daily. Do not invent data not present in the summary below.

CANDIDATE SIGNAL SUMMARY:
${JSON.stringify(summary)}`;
