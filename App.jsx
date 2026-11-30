import React, { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const SAMPLE_SCENARIOS = [
  {
    id: 1,
    category: "Education · 3D Example",
    domain: "Education",
    title: "3D vector cross product & perpendicular normal",
    description:
      "Explain the geometric meaning of the cross product A × B in 3D space for A = (2, 0, 1) and B = (0, 2, 1), compute its magnitude, and show a 3D visual example of A, B, and the resulting normal vector.",
    prompt:
      "Explain the geometric meaning of the cross product A × B in 3D space for A = (2, 0, 1) and B = (0, 2, 1), compute its magnitude, and show a 3D visual example of A, B, and the resulting normal vector.",
    date: "Nov 28",
  },
  {
    id: 2,
    category: "Coding & Debugging",
    domain: "Coding",
    title: "Fix sliding-window Python deduplication bug",
    description:
      "My Python function `dedupe_consecutive_sorted(nums)` is supposed to remove duplicates in-place and return the new length, but it skips elements when three identical values appear in a row. Give me the corrected Python...",
    prompt:
      "My Python function `dedupe_consecutive_sorted(nums)` is supposed to remove duplicates in-place and return the new length, but it skips elements when three identical values appear in a row. Give me the corrected Python implementation and explain the fix.",
    date: "Nov 28",
  },
];

export default function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All Domains");
  const [outputLanguage, setOutputLanguage] = useState("English");
  const [auto2D, setAuto2D] = useState(false);
  const [auto3D, setAuto3D] = useState(false);
  const [problemText, setProblemText] = useState("");
  const [cases, setCases] = useState([
    {
      id: "init-1",
      title: "3D vector cross product & perpe...",
      domain: "Education",
      date: "Nov 28",
      prompt: SAMPLE_SCENARIOS[0].prompt,
      result: null,
    },
  ]);
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const filteredCases = cases.filter((c) => {
    const matchesSearch = c.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesDomain =
      selectedDomain === "All Domains" || c.domain === selectedDomain;
    return matchesSearch && matchesDomain;
  });

  const handleNewCase = () => {
    setActiveCaseId(null);
    setProblemText("");
    setAnalysisResult(null);
    setErrorMsg("");
  };

  const handleSelectCase = (item) => {
    setActiveCaseId(item.id);
    setProblemText(item.prompt);
    setAnalysisResult(item.result);
    setErrorMsg("");
  };

  const handleRunAnalysis = async (customPrompt) => {
    const textToAnalyze = (
      typeof customPrompt === "string" ? customPrompt : problemText
    ).trim();
    if (!textToAnalyze) {
      setErrorMsg("Please enter a problem statement first.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const response = await fetch(`${API_URL}/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: textToAnalyze,
          language: outputLanguage,
          auto_2d: auto2D,
          auto_3d: auto3D,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.detail || data.message || "Analysis request failed."
        );
      }

      const formattedResult =
        typeof data === "string"
          ? data
          : data.solution ||
            data.result ||
            data.answer ||
            JSON.stringify(data, null, 2);

      setAnalysisResult(formattedResult);

      const newCase = {
        id: Date.now().toString(),
        title:
          textToAnalyze.length > 34
            ? `${textToAnalyze.slice(0, 34)}...`
            : textToAnalyze,
        domain: selectedDomain === "All Domains" ? "General" : selectedDomain,
        date: "Today",
        prompt: textToAnalyze,
        result: formattedResult,
      };
      setCases((prev) => [newCase, ...prev]);
      setActiveCaseId(newCase.id);
    } catch (err) {
      setErrorMsg(err.message || "Unable to connect to backend.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRunAnalysis();
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-[#0f172a] font-sans">
      {/* Left Sidebar */}
      <aside className="w-[248px] shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between">
        <div className="p-3.5 space-y-3">
          {/* Brand Title */}
          <div className="px-1 pt-0.5 pb-1">
            <span className="text-[17px] font-bold tracking-tight text-slate-900">
              Resolve
            </span>
          </div>

          {/* Search Input */}
          <div className="relative">
            <svg
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cases..."
              className="w-full pl-8 pr-2.5 py-1.5 text-[12.5px] bg-white border border-slate-200 rounded-md text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Domain Filter */}
          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
            className="w-full px-2.5 py-1.5 text-[12.5px] font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="All Domains">All Domains</option>
            <option value="Education">Education</option>
            <option value="Coding">Coding</option>
            <option value="Business">Business</option>
            <option value="General">General</option>
          </select>

          {/* Case History */}
          <div className="pt-2">
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[11px] font-semibold text-slate-400">
                Case History
              </span>
              <span className="text-[11px] text-slate-400">
                {filteredCases.length}
              </span>
            </div>

            <div className="space-y-1">
              {filteredCases.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectCase(item)}
                  className={`w-full text-left px-2.5 py-2 rounded-md transition ${
                    activeCaseId === item.id
                      ? "bg-blue-50 text-blue-900"
                      : "hover:bg-slate-50 text-slate-800"
                  }`}
                >
                  <div className="text-[12px] font-semibold truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {item.domain} · {item.date}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Sidebar Controls */}
        <div className="p-3 border-t border-slate-200 space-y-2.5 text-[12px]">
          <div className="flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <span className="text-slate-400">🌐</span>
              Output Language
            </span>
            <button
              type="button"
              onClick={() => setOutputLanguage("English")}
              className="text-[11px] text-blue-600 hover:underline font-medium"
            >
              Custom
            </button>
          </div>

          <select
            value={outputLanguage}
            onChange={(e) => setOutputLanguage(e.target.value)}
            className="w-full px-2.5 py-1.5 text-[12px] bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="English">English</option>
            <option value="Français">Français</option>
            <option value="العربية">العربية</option>
          </select>

          <button
            type="button"
            onClick={() => setAuto2D((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <span className="flex items-center gap-2 text-[12px]">
              <span className="text-slate-400">📈</span>
              Auto 2D Modeling
            </span>
            <span className="text-[10.5px] font-semibold text-slate-400">
              {auto2D ? "ON" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAuto3D((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <span className="flex items-center gap-2 text-[12px]">
              <span className="text-slate-400">🧊</span>
              Auto 3D Modeling
            </span>
            <span className="text-[10.5px] font-semibold text-slate-400">
              {auto3D ? "ON" : "OFF"}
            </span>
          </button>

          <div className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700">
            <span className="flex items-center gap-2 text-[12px]">
              <span className="text-slate-400">🧮</span>
              Math Verifier
            </span>
            <span className="text-[10.5px] text-slate-400">Tool</span>
          </div>

          <div className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700">
            <span className="flex items-center gap-2 text-[12px]">
              <span className="text-slate-400">&gt;_</span>
              Code Verifier
            </span>
            <span className="text-[10.5px] text-slate-400">Tool</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-12 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="text-slate-400 font-medium">Cases</span>
            <span className="text-slate-300">&gt;</span>
            <span className="font-semibold text-slate-800">New Analysis</span>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={outputLanguage}
              onChange={(e) => setOutputLanguage(e.target.value)}
              className="px-2.5 py-1 text-[12px] font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="English">English</option>
              <option value="Français">Français</option>
              <option value="العربية">العربية</option>
            </select>

            <button
              type="button"
              onClick={handleNewCase}
              className="px-3 py-1 text-[12px] font-semibold bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-md transition cursor-pointer"
            >
              + New Case
            </button>
          </div>
        </header>

        {/* Center Workspace */}
        <main className="flex-1 px-8 py-7 max-w-[1120px] w-full">
          <h1 className="text-[28px] leading-[1.2] font-bold tracking-tight text-slate-900">
            Describe the problem,
            <br />
            numbers, and hard constraints.
          </h1>
          <p className="mt-2.5 text-[13.5px] text-slate-500 max-w-2xl">
            Separates surface symptoms from root causes, verifies budgets and
            timelines with safe expression evaluation, and delivers localized
            reports in your chosen output language.
          </p>

          {/* Composer Card */}
          <div className="mt-6 bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            {/* Card Top Bar */}
            <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
              <span className="font-semibold text-slate-700">
                Problem Statement &amp; Constraints
              </span>

              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={auto2D}
                    onChange={(e) => setAuto2D(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-0"
                  />
                  <span>Auto 2D Modeling</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={auto3D}
                    onChange={(e) => setAuto3D(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-0"
                  />
                  <span>Auto 3D Modeling</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">Output Language:</span>
                  <select
                    value={outputLanguage}
                    onChange={(e) => setOutputLanguage(e.target.value)}
                    className="px-2 py-0.5 text-[11.5px] font-medium bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:border-blue-500"
                  >
                    <option value="English">English</option>
                    <option value="Français">Français</option>
                    <option value="العربية">العربية</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Textarea */}
            <textarea
              rows={5}
              value={problemText}
              onChange={(e) => setProblemText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Example: Monthly revenue is $4,200 against $5,650 in fixed costs with $11,600 in reserves. How do we close the gap within 6 months?"
              className="w-full px-4 py-3.5 text-[13px] text-slate-800 placeholder-slate-300 bg-white resize-y focus:outline-none"
            />

            {/* Card Footer */}
            <div className="px-4 py-2.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="text-[11px] text-slate-400">
                Press{" "}
                <span className="font-semibold text-slate-500">
                  Ctrl + Enter
                </span>{" "}
                (or{" "}
                <span className="font-semibold text-slate-500">
                  Cmd + Enter
                </span>
                ) to analyze · Output in{" "}
                <span className="font-semibold text-slate-600">
                  {outputLanguage}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleRunAnalysis()}
                disabled={isLoading}
                className="px-3.5 py-1.5 text-[12px] font-semibold bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-60 text-white rounded-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isLoading ? "Analyzing..." : "Analyze & Solve"}</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-3 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-[12.5px] text-red-700">
              {errorMsg}
            </div>
          )}

          {analysisResult && (
            <div className="mt-5 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="text-[12px] font-semibold text-blue-600 mb-2">
                Analysis Result
              </div>
              <pre className="whitespace-pre-wrap text-[13px] text-slate-800 font-sans leading-relaxed">
                {analysisResult}
              </pre>
            </div>
          )}

          {/* Sample Scenarios */}
          <section className="mt-7">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[12.5px] font-semibold text-slate-700">
                Sample Scenarios
              </h2>
              <span className="text-[11px] text-slate-400">
                Select any scenario to populate or run immediately
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SAMPLE_SCENARIOS.map((scenario) => (
                <div
                  key={scenario.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    <div className="text-[11px] font-medium text-blue-600 mb-1">
                      {scenario.category}
                    </div>
                    <h3 className="text-[13.5px] font-bold text-slate-900 mb-1.5">
                      {scenario.title}
                    </h3>
                    <p className="text-[12px] text-slate-500 leading-relaxed line-clamp-3">
                      {scenario.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-2 flex items-center justify-between text-[11.5px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setProblemText(scenario.prompt)}
                      className="text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Load into editor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProblemText(scenario.prompt);
                        handleRunAnalysis(scenario.prompt);
                      }}
                      className="text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      Run analysis
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
