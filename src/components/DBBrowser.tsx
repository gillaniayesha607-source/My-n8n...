import { useState } from 'react';
import { Database, Play, Code, AlertCircle, RefreshCw, Terminal, CheckCircle2, Trash } from 'lucide-react';
import { DatabaseTable } from '../types';

interface DBBrowserProps {
  tables: DatabaseTable[];
  onRefresh: () => void;
  onExecuteSqlDirect: (sql: string) => Promise<{
    success: boolean;
    rows?: any[];
    affectedRows?: number;
    error?: string;
  }>;
}

export default function DBBrowser({ tables, onRefresh, onExecuteSqlDirect }: DBBrowserProps) {
  const [selectedTableName, setSelectedTableName] = useState<string>(tables[0]?.name || 'support_tickets');
  const [sqlStatement, setSqlStatement] = useState<string>('SELECT * FROM support_tickets;');
  const [sqlResult, setSqlResult] = useState<{
    success: boolean;
    rows?: any[];
    affectedRows?: number;
    error?: string;
  } | null>(null);
  const [executing, setExecuting] = useState(false);

  const activeTable = tables.find((t) => t.name === selectedTableName) || tables[0];

  const handleRunQuery = async (query: string) => {
    setExecuting(true);
    setSqlResult(null);
    try {
      const res = await onExecuteSqlDirect(query);
      setSqlResult(res);
      // If modification SQL query was run, reload main table repositories to capture state
      if (res.success && !query.trim().toLowerCase().startsWith('select')) {
        await onRefresh();
      }
    } catch (err: any) {
      setSqlResult({ success: false, error: err.message || 'System error' });
    } finally {
      setExecuting(false);
    }
  };

  const sqlPresets = [
    {
      label: 'Fetch Tickets',
      sql: 'SELECT * FROM support_tickets;',
    },
    {
      label: 'New Leads List',
      sql: "SELECT * FROM leads WHERE status = 'New';",
    },
    {
      label: 'Insert New Lead',
      sql: "INSERT INTO leads (contact_name, company, email, deal_value, status, notes) VALUES ('Sarah Connor', 'SkyNet Shield', 'sarah@shield.org', 12500, 'New', 'Interested in lead webhooks.');",
    },
    {
      label: 'Archive Ticket',
      sql: "UPDATE support_tickets SET status = 'Archived' WHERE id = 1;",
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Tables schema browser and query log */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-gray-50 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-50 text-orange-600 rounded-lg">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">PostgreSQL Relational Browser</h3>
                <p className="text-xs text-gray-400">Inspect live tables modified by automations</p>
              </div>
            </div>

            {/* Selector tabs for tables */}
            <div className="flex bg-gray-50 p-1 rounded-lg">
              {tables.map((t) => (
                <button
                  key={t.name}
                  onClick={() => setSelectedTableName(t.name)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
                    selectedTableName === t.name
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {t.name} ({t.rows.length})
                </button>
              ))}
              <button
                onClick={onRefresh}
                className="p-1.5 text-gray-400 hover:text-orange-600 transition cursor-pointer"
                title="Refresh Table Data"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Table Data View */}
          {activeTable ? (
            <div className="space-y-4">
              {/* Columns Header schema indicator */}
              <div className="bg-gray-50/50 rounded-lg p-2.5 flex flex-wrap gap-2 text-[10px] font-mono border border-gray-100/50 text-gray-500">
                <span className="font-semibold text-gray-700 uppercase">Schema cols:</span>
                {activeTable.columns.map((col) => (
                  <span key={col.name} className="bg-white border border-gray-100 px-1.5 py-0.5 rounded">
                    {col.name} ({col.type.toLowerCase()})
                  </span>
                ))}
              </div>

              {/* Rows List Grid */}
              {activeTable.rows.length === 0 ? (
                <div className="text-center py-12 rounded-xl border border-dashed border-gray-100 bg-gray-50/50">
                  <Database className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-400">No records stored currently in relation table "{activeTable.name}"</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-100">
                  <table className="min-w-full divide-y divide-gray-100 text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        {activeTable.columns.map((col) => (
                          <th
                            key={col.name}
                            className="px-4 py-3 text-left font-serif font-semibold text-gray-500 uppercase tracking-wider"
                          >
                            {col.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {activeTable.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 transition">
                          {activeTable.columns.map((col) => {
                            const val = row[col.name];
                            return (
                              <td key={col.name} className="px-4 py-3 whitespace-nowrap text-gray-700 font-mono">
                                {col.name === 'id' ? (
                                  <span className="font-semibold text-orange-600 bg-orange-50 px-1 py-0.5 rounded text-[10px]">
                                    {val}
                                  </span>
                                ) : typeof val === 'object' ? (
                                  JSON.stringify(val)
                                ) : col.type === 'TIMESTAMP' && val ? (
                                  new Date(val).toLocaleTimeString()
                                ) : (
                                  String(val === undefined ? '' : val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <p className="text-center py-6 text-xs text-gray-400">No active tables found inside PostgreSQL pool.</p>
          )}
        </div>
      </div>

      {/* SQL CLI Terminal side Panel */}
      <div className="space-y-6">
        <div className="bg-gray-900 text-gray-100 rounded-xl border border-gray-800 p-6 shadow-md shadow-gray-950/20 flex flex-col h-full">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Terminal className="h-4.5 w-4.5 text-orange-500" />
              <span className="text-xs font-semibold tracking-wide uppercase font-mono">Sim-SQL Terminal</span>
            </div>
            <span className="text-[10px] text-gray-500 font-mono">POSTGRES v16.3</span>
          </div>

          {/* Quick statement selection chips */}
          <div className="mb-4">
            <span className="text-[10px] text-gray-500 font-mono block mb-2">Preset Statements:</span>
            <div className="flex flex-wrap gap-1.5">
              {sqlPresets.map((preset, pIdx) => (
                <button
                  key={pIdx}
                  onClick={() => setSqlStatement(preset.sql)}
                  className="bg-gray-800/40 hover:bg-orange-600/10 hover:text-orange-400 border border-gray-800 rounded-md px-2 py-0.5 text-[10px] font-mono cursor-pointer transition text-gray-400"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Code input field */}
          <div className="flex-1 min-h-[140px] mb-4 relative">
            <textarea
              value={sqlStatement}
              onChange={(e) => setSqlStatement(e.target.value)}
              placeholder="SELECT * FROM table;"
              className="w-full h-full bg-gray-950/60 border border-gray-800 p-3 font-mono text-xs rounded-lg text-emerald-400 focus:outline-none focus:border-orange-500/50 resize-none leading-relaxed"
            />
          </div>

          {/* Execute CTA */}
          <button
            onClick={() => handleRunQuery(sqlStatement)}
            disabled={executing || !sqlStatement.trim()}
            className="w-full h-10 rounded-lg bg-orange-600 hover:bg-orange-700 disabled:opacity-40 flex items-center justify-center gap-2 text-xs font-semibold tracking-wide text-white transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {executing ? 'Executing Transaction...' : 'Run Statement (SQL)'}
          </button>

          {/* SQL Output console feedback block */}
          {sqlResult && (
            <div className="mt-4 border-t border-gray-800 pt-3">
              <p className="text-[10px] text-gray-500 font-mono mb-1">Terminal Response Output:</p>
              {sqlResult.success ? (
                <div className="bg-gray-950 p-3 rounded border border-emerald-950 text-emerald-400 text-xs font-mono max-h-56 overflow-y-auto space-y-2">
                  <div className="flex items-center gap-1.5 text-[10px] text-green-500">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>TRANSACTION COMMIT SUCCESSFUL</span>
                  </div>
                  {sqlResult.affectedRows !== undefined && (
                    <p className="text-[10px] text-gray-400">Affected Row Count: {sqlResult.affectedRows}</p>
                  )}
                  {sqlResult.rows && sqlResult.rows.length > 0 ? (
                    <pre className="overflow-x-auto pt-1 border-t border-emerald-950 text-[10px] lowercase leading-tight">
                      {JSON.stringify(sqlResult.rows, null, 2)}
                    </pre>
                  ) : (
                    sqlResult.affectedRows === 0 && <p className="text-[10px] text-gray-500">No match records modified.</p>
                  )}
                </div>
              ) : (
                <div className="bg-gray-950 p-3 rounded border border-red-950 text-red-400 text-xs font-mono flex gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
                  <div>
                    <span className="font-semibold block text-[10px] text-red-500">RELATIONAL OPERATIONAL FAILURE</span>
                    <p className="text-[10px] leading-tight text-gray-400">{sqlResult.error}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
