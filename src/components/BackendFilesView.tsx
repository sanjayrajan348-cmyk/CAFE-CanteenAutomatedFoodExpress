import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText, Search } from 'lucide-react';
import { STEP_1_FILES, type ProjectFile } from '../data/projectFiles';
import { triggerFileDownload } from '../lib/zipExport';

interface BackendFilesViewProps {
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

export function BackendFilesView({
  selectedPath,
  onSelectPath,
}: BackendFilesViewProps) {
  const [query, setQuery] = useState('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STEP_1_FILES;
    return STEP_1_FILES.filter(
      (file) =>
        file.path.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.content.toLowerCase().includes(q),
    );
  }, [query]);

  const activeFile: ProjectFile =
    STEP_1_FILES.find((f) => f.path === selectedPath) ?? STEP_1_FILES[0];

  const lines = useMemo(() => {
    const trimmed = activeFile.content.endsWith('\n')
      ? activeFile.content.slice(0, -1)
      : activeFile.content;
    return trimmed.split('\n');
  }, [activeFile]);

  async function handleCopy(file: ProjectFile) {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === file.path ? null : prev));
      }, 2000);
    } catch {
      // Fallback textarea copy if clipboard API is restricted in iframe.
      const area = document.createElement('textarea');
      area.value = file.content;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedPath(file.path);
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === file.path ? null : prev));
      }, 2000);
    }
  }

  function handleDownload(file: ProjectFile) {
    triggerFileDownload(file.label, file.content, 'text/plain;charset=utf-8');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Step 1 Backend Files
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Every file below is copied verbatim from the repository and checked with
            Python 3.11 syntax compilation.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {STEP_1_FILES.length} files · Copy individual files or download the ZIP
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* File sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-lg border border-slate-200 bg-white overflow-hidden self-start">
          <div className="border-b border-slate-200 p-3">
            <label htmlFor="file-filter" className="sr-only">
              Filter backend files
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="file-filter"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search files or symbols..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredFiles.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-700">No matching files</p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-2 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isActive = file.path === activeFile.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => onSelectPath(file.path)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-emerald-50 text-slate-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 font-mono text-[13px] font-medium">
                        {file.language === 'python' ? (
                          <FileCode2
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <FileText
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{file.path}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                        {file.lineCount}L
                      </span>
                    </span>
                    <span className="line-clamp-1 pl-6 text-xs text-slate-500">
                      {file.summary}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Code viewer panel */}
        <section className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-sm text-slate-900 truncate">
                  {activeFile.path}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums whitespace-nowrap">
                  {activeFile.lineCount} lines
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">{activeFile.summary}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy File
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download
              </button>
            </div>
          </div>

          <div className="max-h-[620px] overflow-auto bg-slate-950 p-4 text-[13px] leading-6 text-slate-100">
            <pre className="font-mono min-w-max">
              <code>
                {lines.map((line, idx) => (
                  <div key={`${activeFile.path}-${idx + 1}`} className="flex">
                    <span
                      aria-hidden="true"
                      className="w-10 shrink-0 select-none pr-4 text-right text-slate-500 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                    <span className="whitespace-pre text-slate-100">{line || ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
