import { useState } from 'react';

function App() {
  const [session, setSession] = useState(null);
  const [ngrokUrl, setNgrokUrl] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState('code');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [polling, setPolling] = useState(false);

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          type,
          webhook_url: ngrokUrl ? `${ngrokUrl}/api/webhooks/abeni` : '',
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to create session');
      setSession(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const pollResult = async () => {
    if (!session) return;
    setPolling(true);
    try {
      const response = await fetch(`/api/session/${session.session_id}/result`);
      const data = await response.json();
      if (data.ready) {
        setResult(data.data);
      } else {
        alert('Result not ready yet. Make sure you finished the assessment and the webhook has fired.');
      }
    } catch (err) {
      alert('Error fetching result: ' + err.message);
    }
    setPolling(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-4">
          <h1 className="text-3xl font-bold text-white tracking-tight">Abeni Assessment Demo</h1>
          <p className="text-slate-400 mt-2">Embed AI-scored technical assessments.</p>
        </header>

        {error && (
          <div className="p-4 bg-red-900/50 border border-red-500/50 rounded-lg text-red-200">
            {error}
          </div>
        )}

        {!session ? (
          <section className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl">
            <h2 className="text-xl font-semibold mb-4 text-white">1. Create a Session</h2>
            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Ngrok URL (for webhooks)</label>
                <input 
                  type="url" 
                  value={ngrokUrl} 
                  onChange={e => setNgrokUrl(e.target.value)} 
                  placeholder="https://1234.ngrok-free.app"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">Run `ngrok http 3001` and paste the URL here so Abeni can reach your local backend.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Candidate Email</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Candidate Name</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Assessment Type</label>
                <select 
                  value={type} 
                  onChange={e => setType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="code">Coding Assessment</option>
                  <option value="frontend">Frontend Assessment</option>
                  <option value="sql">SQL Assessment</option>
                  <option value="written">Written Assessment</option>
                  <option value="design">Design Assessment</option>
                  <option value="qa">QA Assessment</option>
                </select>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-6 rounded-lg shadow-lg shadow-blue-500/20 transition disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Session'}
              </button>
            </form>
          </section>
        ) : (
          <div className="space-y-8">
            <section className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">2. Candidate View (Embed)</h2>
                <div className="flex gap-3">
                  <button onClick={() => setSession(null)} className="text-sm text-slate-400 hover:text-white transition">Cancel</button>
                  <a href={session.session_url} target="_blank" rel="noreferrer" className="text-sm text-blue-400 hover:text-blue-300 transition">Open in new tab ↗</a>
                </div>
              </div>
              <div className="rounded-lg overflow-hidden border border-slate-700 h-[600px] bg-[#0a0d14]">
                <iframe 
                  src={session.embed_url} 
                  className="w-full h-full"
                  allow="camera; microphone; clipboard-read; clipboard-write"
                  title="Abeni Assessment"
                />
              </div>
            </section>

            <section className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">3. Recruiter View (Results)</h2>
                <button 
                  onClick={pollResult}
                  disabled={polling}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-1.5 px-4 rounded-lg shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {polling ? 'Checking...' : 'Check Webhook Result'}
                </button>
              </div>

              {result ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
                      <span className="text-2xl font-bold text-blue-400">{result.score}</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{result.candidate.name} ({result.candidate.email})</h3>
                      <p className="text-sm text-slate-400 capitalize">{result.assessment_type} Assessment</p>
                    </div>
                  </div>

                  <div className="bg-slate-950 rounded-lg p-5 border border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">AI Summary</h4>
                    <p className="text-slate-300 leading-relaxed">{result.evaluation?.summary || 'No summary provided.'}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950 rounded-lg p-5 border border-emerald-900/30">
                      <h4 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-3">Strengths</h4>
                      <ul className="space-y-2">
                        {result.evaluation?.strengths?.map((s, i) => (
                          <li key={i} className="flex gap-2 text-sm text-slate-300">
                            <span className="text-emerald-500">✓</span> {s}
                          </li>
                        )) || <p className="text-slate-500 text-sm">None</p>}
                      </ul>
                    </div>
                    <div className="bg-slate-950 rounded-lg p-5 border border-amber-900/30">
                      <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Improvements</h4>
                      <ul className="space-y-2">
                        {result.evaluation?.improvements?.map((s, i) => (
                          <li key={i} className="flex gap-2 text-sm text-slate-300">
                            <span className="text-amber-500">!</span> {s}
                          </li>
                        )) || <p className="text-slate-500 text-sm">None</p>}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="bg-slate-950 rounded-lg p-5 border border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Section Scores</h4>
                    <div className="space-y-3">
                      {result.evaluation?.sections?.map((sec, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-200 text-sm">{sec.criterion}</p>
                            <p className="text-xs text-slate-500 truncate max-w-md">{sec.feedback}</p>
                          </div>
                          <span className="font-mono text-sm text-blue-300">{sec.score}/100</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="text-center py-10 bg-slate-950 rounded-lg border border-slate-800 border-dashed">
                  <p className="text-slate-500">Waiting for webhook... Take the test above and submit.</p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
