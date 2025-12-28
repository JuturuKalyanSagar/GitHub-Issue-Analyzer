import React, { useState } from 'react';
import { fetchOpenIssues } from './services/github';
import { saveIssues, getCachedIssues, listCachedRepos } from './services/storage';
import { analyzeIssuesWithLLM } from './services/llm';
import { LogEntry, ScanRequest, ScanResponse, AnalyzeRequest, AnalyzeResponse } from './types';
import TerminalOutput from './components/TerminalOutput';
import ReactMarkdown from 'react-markdown';

// Icons from Lucide (using SVG directly to avoid dependency if not pre-installed, but usually imported from lucide-react)
const PlayIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
);
const RefreshIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>
);
const DatabaseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
);

const DEFAULT_PROMPT = "Find themes across recent issues and recommend what the maintainers should fix first";

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'scan' | 'analyze'>('scan');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [scanRepo, setScanRepo] = useState('facebook/react');
  const [analyzeRepo, setAnalyzeRepo] = useState('facebook/react');
  const [analyzePrompt, setAnalyzePrompt] = useState(DEFAULT_PROMPT);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  const addLog = (type: LogEntry['type'], method: string, endpoint: string, data: any) => {
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString(),
      type,
      method,
      endpoint,
      data
    };
    setLogs(prev => [...prev, entry]);
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAnalysisResult(null);

    const requestData: ScanRequest = { repo: scanRepo };
    addLog('request', 'POST', '/scan', requestData);

    try {
      // 1. Fetch from GitHub
      const issues = await fetchOpenIssues(scanRepo);
      
      // 2. Cache locally
      const cached = saveIssues(scanRepo, issues);

      // 3. Return response
      const response: ScanResponse = {
        repo: scanRepo,
        issues_fetched: issues.length,
        cached_successfully: cached,
      };

      if (!cached) {
        response.message = "Failed to save to localStorage (quota might be full).";
      }

      addLog('response', 'POST', '/scan', response);
      
      // Update analyze repo input for convenience
      setAnalyzeRepo(scanRepo);

    } catch (error: any) {
      addLog('error', 'POST', '/scan', { error: error.message || 'Unknown error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAnalysisResult(null);

    const requestData: AnalyzeRequest = { repo: analyzeRepo, prompt: analyzePrompt };
    addLog('request', 'POST', '/analyze', requestData);

    try {
      // 1. Check Cache
      const issues = getCachedIssues(analyzeRepo);
      
      if (!issues || issues.length === 0) {
        throw new Error(`No cached issues found for ${analyzeRepo}. Please scan the repository first.`);
      }

      // 2. Call LLM
      const analysisText = await analyzeIssuesWithLLM(analyzeRepo, issues, analyzePrompt);

      // 3. Return Response
      const response: AnalyzeResponse = {
        repo: analyzeRepo,
        analysis: analysisText
      };

      addLog('response', 'POST', '/analyze', response);
      setAnalysisResult(analysisText);

    } catch (error: any) {
      addLog('error', 'POST', '/analyze', { error: error.message || 'Unknown error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-gray-100 p-4 lg:p-8 font-sans">
      <header className="max-w-6xl mx-auto mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
            GitHub Issue Analyst
          </h1>
          <p className="text-gray-400 mt-2">
            Serverless dashboard to fetch, cache, and analyze repo issues with Gemini AI.
          </p>
        </div>
        <div className="flex gap-2 text-sm text-gray-500">
          <span className="flex items-center gap-1"><DatabaseIcon /> LocalStorage Cache</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Column: Controls */}
        <div className="space-y-6">
          
          {/* Tabs */}
          <div className="flex p-1 bg-neutral-800 rounded-lg">
            <button
              onClick={() => setActiveTab('scan')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                activeTab === 'scan' 
                  ? 'bg-neutral-700 text-white shadow' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              /scan endpoint
            </button>
            <button
              onClick={() => setActiveTab('analyze')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                activeTab === 'analyze' 
                  ? 'bg-neutral-700 text-white shadow' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              /analyze endpoint
            </button>
          </div>

          <div className="bg-neutral-800 p-6 rounded-xl border border-neutral-700 shadow-lg relative">
            {isLoading && (
               <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-[1px] rounded-xl flex items-center justify-center z-10">
                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
               </div>
            )}

            {activeTab === 'scan' ? (
              <form onSubmit={handleScan} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">
                    Repository (owner/name)
                  </label>
                  <input
                    type="text"
                    value={scanRepo}
                    onChange={(e) => setScanRepo(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-600 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="e.g. facebook/react"
                    required
                  />
                </div>
                
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <RefreshIcon />
                    Scan & Cache Issues
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 mt-4">
                  * Fetches up to 50 recent open issues from GitHub REST API.<br/>
                  * Stores data in browser LocalStorage (simulating database).
                </p>
              </form>
            ) : (
              <form onSubmit={handleAnalyze} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">
                    Repository (must be cached)
                  </label>
                  <select
                     value={analyzeRepo}
                     onChange={(e) => setAnalyzeRepo(e.target.value)}
                     className="w-full bg-neutral-900 border border-neutral-600 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  >
                    {listCachedRepos().length === 0 && <option value="">No cached repos found</option>}
                    {listCachedRepos().map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                    {!listCachedRepos().includes(analyzeRepo) && analyzeRepo && (
                      <option value={analyzeRepo}>{analyzeRepo} (Not Cached)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">
                    Prompt
                  </label>
                  <textarea
                    value={analyzePrompt}
                    onChange={(e) => setAnalyzePrompt(e.target.value)}
                    rows={4}
                    className="w-full bg-neutral-900 border border-neutral-600 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all resize-none"
                    placeholder="Ask something about the issues..."
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <PlayIcon />
                    Analyze with Gemini
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Analysis Result View */}
          {analysisResult && (
            <div className="bg-neutral-800 p-6 rounded-xl border border-neutral-700 shadow-lg">
              <h3 className="text-lg font-semibold text-white mb-4 border-b border-gray-700 pb-2">Analysis Result</h3>
              <div className="prose prose-invert prose-sm max-w-none">
                <ReactMarkdown>{analysisResult}</ReactMarkdown>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Terminal Output */}
        <div className="h-[600px] lg:h-auto lg:min-h-[600px] sticky top-8">
           <TerminalOutput logs={logs} />
        </div>

      </main>
    </div>
  );
};

export default App;