import { createContext, useContext, useState, useMemo } from 'react';

// Holds the latest result from each analyser page so the Dashboard can show
// a single combined view. In-memory only, same lifetime as everything else
// in this app (resets on refresh).
const ScoresContext = createContext(null);

const empty = {
  resume: null, // { overall_score, summary_verdict, ... } from ResumeAnalyserPage
  github: null, // { overall_score, summary_verdict, ... } from GithubInsightsPage
  linkedin: null, // { overall_score, summary_verdict, ... } from LinkedinInsightsPage
  coding: null, // { lc, cf, cc, analysis } from CodingProfilesPage
  overall: null, // result of the combined "generate overall score" call
};

export function ScoresProvider({ children }) {
  const [resume, setResume] = useState(empty.resume);
  const [github, setGithub] = useState(empty.github);
  const [linkedin, setLinkedin] = useState(empty.linkedin);
  const [coding, setCoding] = useState(empty.coding);
  const [overall, setOverall] = useState(empty.overall);

  const value = useMemo(() => ({
    resume, setResume,
    github, setGithub,
    linkedin, setLinkedin,
    coding, setCoding,
    overall, setOverall,
  }), [resume, github, linkedin, coding, overall]);

  return <ScoresContext.Provider value={value}>{children}</ScoresContext.Provider>;
}

export function useScores() {
  return useContext(ScoresContext);
}
