import { ArrowRight, Check, Clock, Folder, FileCode2, FileText } from 'lucide-react';
import { FULL_FOLDER_TREE, STEP_1_FILES } from '../data/projectFiles';

interface BlueprintViewProps {
  onOpenFile: (path: string) => void;
  onNavigate: (tab: 'files' | 'sandbox' | 'setup') => void;
}

const STEP_1_PATHS = new Set(STEP_1_FILES.map((file) => file.path));

export function BlueprintView({ onOpenFile, onNavigate }: BlueprintViewProps) {
  const totalLines = STEP_1_FILES.reduce((sum, file) => sum + file.lineCount, 0);

  return (
    <div className="space-y-8">
      {/* Intro summary */}
      <section className="flex flex-col gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-emerald-700">
            Step 1 of 2 · FastAPI backend ready · Flutter screens awaiting confirmation
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            CAFE: Canteen Automated Food Express
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600">
            Digital college canteen ordering designed to shorten peak-hour queues.
            This milestone delivers the complete Python FastAPI backend, SQLite WAL
            schema, WebSocket status hub, seed data, ignore rules, and README.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sandbox')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open API Sandbox
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('files')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Backend Files
          </button>
        </div>
      </section>

      {/* Key deliverables summary strip */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Generated files</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {STEP_1_FILES.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">8 backend · 2 root</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Lines of source</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {totalLines}
          </p>
          <p className="mt-1 text-xs text-slate-500">Syntax verified</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">API endpoints</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums font-mono">
            10
          </p>
          <p className="mt-1 text-xs text-slate-500">8 REST · 2 WebSocket</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Seeded menu items</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums font-mono">
            12
          </p>
          <p className="mt-1 text-xs text-slate-500">4 canteen categories</p>
        </div>
      </section>

      {/* Main split: Folder tree + Architecture & Step Roadmap */}
      <section className="grid gap-8 lg:grid-cols-12">
        {/* Complete project tree */}
        <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">
              Complete Project Structure
            </h2>
            <span className="text-xs text-slate-500">
              Click any Step 1 file to inspect
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {FULL_FOLDER_TREE.map((entry) => {
              const isInspectable =
                entry.kind === 'file' && STEP_1_PATHS.has(entry.path);
              const indentPx = entry.depth * 20;

              if (isInspectable) {
                return (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={() => onOpenFile(entry.path)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-2 text-left transition-colors hover:bg-emerald-50/60 cursor-pointer"
                  >
                    <span
                      className="flex min-w-0 items-center gap-2 font-mono text-[13px] text-slate-900"
                      style={{ paddingLeft: indentPx }}
                    >
                      {entry.name.endsWith('.py') ? (
                        <FileCode2
                          className="h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileText
                          className="h-4 w-4 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate font-medium">{entry.name}</span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="hidden text-slate-500 sm:inline">
                        {entry.note}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 whitespace-nowrap">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Ready
                      </span>
                    </span>
                  </button>
                );
              }

              return (
                <div
                  key={entry.path}
                  className="flex items-center justify-between gap-4 px-5 py-2"
                >
                  <span
                    className="flex min-w-0 items-center gap-2 font-mono text-[13px] text-slate-700"
                    style={{ paddingLeft: indentPx }}
                  >
                    {entry.kind === 'folder' ? (
                      <Folder
                        className={`h-4 w-4 shrink-0 ${
                          entry.step === 1 ? 'text-slate-600' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                    ) : (
                      <FileCode2
                        className="h-4 w-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`truncate ${
                        entry.kind === 'folder' ? 'font-semibold' : ''
                      } ${entry.step === 2 ? 'text-slate-500' : ''}`}
                    >
                      {entry.name}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0 text-xs">
                    <span className="hidden text-slate-400 sm:inline">
                      {entry.note}
                    </span>
                    {entry.step === 2 ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 whitespace-nowrap">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Step 2
                      </span>
                    ) : (
                      <span className="text-slate-400 whitespace-nowrap">Folder</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Architecture flow + Roadmap */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              System Architecture
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              REST handles menu reads, order creation, and staff updates. WebSockets
              push instant status transitions so students never have to refresh their
              pickup screen.
            </p>
            <div className="space-y-3 pt-1">
              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Client (Step 2)</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  Flutter Mobile App · Provider
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600">
                  http://10.0.2.2:8000 · ws://10.0.2.2:8000
                </p>
              </div>

              <div className="flex items-center justify-center text-xs font-medium text-slate-500">
                REST requests &amp; WebSocket status broadcasts
              </div>

              <div className="rounded-md border border-emerald-200 bg-emerald-50/50 px-4 py-3">
                <p className="text-xs font-medium text-emerald-700">Server (Step 1)</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  FastAPI · Uvicorn · ws_manager.py
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600">
                  /menu · /orders · /ws/orders/&#123;id&#125; · /ws/staff/orders
                </p>
              </div>

              <div className="flex items-center justify-center text-xs font-medium text-slate-500">
                SQLAlchemy 2.0 ORM (WAL mode + FK constraints)
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Persistence (Step 1)</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  SQLite Database (backend/cafe.db)
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600">
                  menu_items · orders · order_items
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Delivery Sequence
            </h2>
            <ol className="space-y-4">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-semibold text-white">
                  1
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Backend foundation &amp; repo setup
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    Folder tree, FastAPI routes, SQLite models, Pydantic schemas,
                    WebSocket manager, seed script, .gitignore, and README are ready
                    to copy or download.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800">
                  2
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Flutter mobile app (awaiting your go-ahead)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    Reply in chat to generate pubspec.yaml, Provider state classes,
                    REST/WebSocket services, Menu, Cart, Live Tracking, Order History,
                    and Staff View screens.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
