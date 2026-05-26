import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Loader2, Play, Code, HelpCircle, ArrowRight } from 'lucide-react';
import { Workflow } from '../types';

interface WorkflowCopilotProps {
  onImportWorkflow: (imported: Workflow) => void;
  activeWorkflow: Workflow | null;
}

interface Message {
  role: 'user' | 'model';
  text: string;
}

export default function WorkflowCopilot({ onImportWorkflow, activeWorkflow }: WorkflowCopilotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Hi! I am your AI Workflow Copilot. I can help you automate email workflows, write PostgreSQL queries, or generate new workflows.\n\nType down what you want, like *'Generate an alert workflow that emails me on big database insertions'* or ask me a question!",
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: textToSend }]);
    setInputText('');
    setLoading(true);

    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          activeWorkflow,
          conversationHistory: messages.slice(-8), // send last 8 turns of context
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            text: `⚠️ **Error:** ${data.error || 'Could not communicate with the Gemini server. Verify API Key is intact.'}`,
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: `❌ **Failed to deliver message:** ${err.message || 'Check network connection.'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQuestions = [
    'Create an auto-responder workflow',
    'Write a SQL query for support archives',
    'Explain how webhooks integration is testable',
  ];

  // Helper parser to detect JSON blocks indicating importable workflows
  const renderMessageContent = (text: string) => {
    const parts = text.split('```');
    return (
      <div className="space-y-3 leading-relaxed text-sm text-gray-700">
        {parts.map((part, index) => {
          // If odd step, it's a code block
          if (index % 2 === 1) {
            const hasJson = part.trim().startsWith('json');
            const codeRaw = part.replace(/^(json|sql|javascript|html)\s*/, '');

            let parsedWf: Workflow | null = null;
            if (hasJson) {
              try {
                // Try extracting workflow JSON structure
                const maybeJson = JSON.parse(codeRaw.trim());
                if (maybeJson.nodes || (maybeJson.workflow && maybeJson.workflow.nodes)) {
                  parsedWf = maybeJson.workflow || maybeJson;
                }
              } catch (e) {
                // Ignore parsing errors for general chat JSON
              }
            }

            return (
              <div key={index} className="my-2 rounded-lg border border-gray-100 bg-gray-50 p-3 font-mono text-xs">
                <div className="mb-2 flex items-center justify-between border-b border-gray-200 pb-1 text-[10px] text-gray-400">
                  <span className="flex items-center gap-1">
                    <Code className="h-3.5 w-3.5" />
                    {hasJson ? 'JSON OBJECT SCHEMA' : 'SQL / SCRIPT'}
                  </span>
                </div>
                <pre className="overflow-x-auto max-h-56 select-text whitespace-pre-wrap">{codeRaw}</pre>

                {parsedWf && (
                  <div className="mt-3 rounded-md bg-orange-50 border border-orange-100 p-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-orange-950 font-sans">Importable Workflow Found!</p>
                        <p className="text-[10px] text-orange-700 font-sans">{parsedWf.name || 'AI Generated Automation'}</p>
                      </div>
                      <button
                        onClick={() => {
                          if (parsedWf) {
                            // Assign unique mock id
                            parsedWf.id = 'wf_copilot_' + Date.now();
                            parsedWf.active = true;
                            onImportWorkflow(parsedWf);
                          }
                        }}
                        className="flex items-center gap-1 rounded bg-orange-600 px-3 py-1.5 font-sans text-xs font-semibold text-white hover:bg-orange-700 transition cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Load into Canvas
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          }

          // Render paragraph segments with basic formatting support (bold stars, list indicators)
          return (
            <div key={index} className="whitespace-pre-wrap">
              {part.split('\n').map((line, lIdx) => {
                let formattedLine = line;
                // bullet formatting
                const isBullet = line.trim().startsWith('* ') || line.trim().startsWith('- ');
                if (isBullet) {
                  formattedLine = line.trim().substring(2);
                }

                // simple bold substitution
                const boldRegex = /\*\*(.*?)\*\*/g;
                const matches = formattedLine.matchAll(boldRegex);
                const segments: React.ReactNode[] = [];
                let lastIndex = 0;

                for (const match of matches) {
                  if (match.index !== undefined) {
                    segments.push(formattedLine.substring(lastIndex, match.index));
                    segments.push(
                      <strong key={match.index} className="font-semibold text-gray-900">
                        {match[1]}
                      </strong>
                    );
                    lastIndex = match.index + match[0].length;
                  }
                }
                segments.push(formattedLine.substring(lastIndex));

                if (isBullet) {
                  return (
                    <div key={lIdx} className="flex gap-2 pl-3 py-0.5">
                      <span className="text-orange-500">•</span>
                      <span>{segments}</span>
                    </div>
                  );
                }

                return <p key={lIdx}>{segments.length > 0 ? segments : formattedLine}</p>;
              })}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
      {/* Header bar */}
      <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/50 px-4 py-3">
        <Sparkles className="h-4 w-4 text-orange-500 animate-pulse" />
        <span className="text-xs font-semibold tracking-wide text-gray-900 uppercase font-sans">
          Copilot Automation Assistant
        </span>
      </div>

      {/* Message thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/10'
                  : 'bg-gray-50 border border-gray-100/50 text-gray-800'
              }`}
            >
              <div className="mb-1 text-[10px] font-mono tracking-wider opacity-60 uppercase">
                {msg.role === 'user' ? 'Your Prompt' : 'Workflow Copilot'}
              </div>
              {msg.role === 'user' ? (
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              ) : (
                renderMessageContent(msg.text)
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 max-w-[85%] rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-400">
              <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
              <span>Thinking with Gemini 3.5...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Suggested prompts toolbar */}
      <div className="border-t border-gray-50 p-2 bg-gray-50/30">
        <p className="text-[10px] px-2 mb-1.5 font-medium text-gray-400 flex items-center gap-1">
          <HelpCircle className="h-3 w-3" /> Quick Recommendations
        </p>
        <div className="flex flex-col gap-1">
          {sampleQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="w-full text-left rounded-md px-2 py-1 text-xs text-gray-500 hover:bg-orange-50 hover:text-orange-950 transition flex items-center justify-between cursor-pointer"
            >
              <span className="truncate">{q}</span>
              <ArrowRight className="h-2.5 w-2.5 text-gray-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Input container */}
      <div className="border-t border-gray-100 p-3 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="flex h-10 gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask Copilot or request action..."
            className="flex-1 rounded-lg border border-gray-200 px-3 text-xs focus:border-orange-500 focus:outline-none transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-600 text-white shadow-md shadow-orange-600/15 hover:bg-orange-700 disabled:opacity-45 disabled:pointer-events-none transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
