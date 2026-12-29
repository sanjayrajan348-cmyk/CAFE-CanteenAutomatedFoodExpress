import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { API_ENDPOINTS, SETUP_COMMANDS } from '../data/projectFiles';

interface CommandBlockProps {
  id: string;
  title: string;
  caption: string;
  code: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
}

function CommandBlock({
  id,
  title,
  caption,
  code,
  copiedId,
  onCopy,
}: CommandBlockProps) {
  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{caption}</p>
        </div>
        <button
          type="button"
          onClick={() => onCopy(id, code)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedId === id ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="flex-1 overflow-x-auto bg-slate-950 px-5 py-4 font-mono text-[13px] leading-6 text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const METHOD_COLOR: Record<string, string> = {
  GET: 'text-emerald-700',
  POST: 'text-slate-900',
  PATCH: 'text-amber-700',
  WS: 'text-blue-700',
};

export function SetupGuideView() {
  const [os, setOs] = useState<'macLinux' | 'windows'>('macLinux');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Local Setup &amp; API Reference
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Exact commands to launch FastAPI, connect the Android Studio emulator
            (<span className="font-mono text-slate-900">10.0.2.2</span>), and prepare
            for Flutter in Step 2.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Operating system"
          className="inline-flex rounded-lg bg-slate-200/70 p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={os === 'macLinux'}
            onClick={() => setOs('macLinux')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              os === 'macLinux'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            macOS / Linux
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={os === 'windows'}
            onClick={() => setOs('windows')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              os === 'windows'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Windows PowerShell
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <CommandBlock
          id="backend-run"
          title="1. Start the FastAPI server"
          caption="Creates .venv, installs dependencies, seeds 12 menu items, and opens port 8000 (Swagger at /docs)."
          code={
            os === 'macLinux'
              ? SETUP_COMMANDS.macLinuxBackend
              : SETUP_COMMANDS.windowsBackend
          }
          copiedId={copiedId}
          onCopy={handleCopy}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <CommandBlock
            id="verify-api"
            title="2. Verify endpoints with curl"
            caption="Quick sanity check before wiring the mobile client."
            code={SETUP_COMMANDS.verifyApi}
            copiedId={copiedId}
            onCopy={handleCopy}
          />
          <CommandBlock
            id="flutter-launch"
            title="3. Launch Flutter app (after Step 2)"
            caption="Run inside mobile_app/ once the Dart screens are generated."
            code={SETUP_COMMANDS.flutterLaunch}
            copiedId={copiedId}
            onCopy={handleCopy}
          />
        </div>

        <CommandBlock
          id="emulator-bridge"
          title="Android Studio emulator bridge configuration"
          caption="Inside the Android emulator, 10.0.2.2 routes straight to localhost on your development computer."
          code={SETUP_COMMANDS.emulatorBridge}
          copiedId={copiedId}
          onCopy={handleCopy}
        />
      </div>

      {/* API contract table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-semibold text-slate-900">
            REST &amp; WebSocket Endpoint Reference
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-2.5">Method</th>
                <th className="px-5 py-2.5">Endpoint</th>
                <th className="px-5 py-2.5">Scope</th>
                <th className="px-5 py-2.5">Purpose</th>
                <th className="px-5 py-2.5">Query / Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {API_ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`} className="hover:bg-slate-50/70">
                  <td
                    className={`px-5 py-3 font-mono text-xs font-semibold whitespace-nowrap ${
                      METHOD_COLOR[ep.method] ?? 'text-slate-900'
                    }`}
                  >
                    {ep.method}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                    {ep.path}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {ep.scope}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-700 min-w-[220px]">
                    {ep.description}
                  </td>
                  <td className="px-5 py-3 font-mono text-[11px] text-slate-600 min-w-[240px]">
                    {ep.queryOrBody}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
