import { useState } from 'react';
import { Download } from 'lucide-react';
import { BlueprintView } from './components/BlueprintView';
import { BackendFilesView } from './components/BackendFilesView';
import { ApiSandboxView } from './components/ApiSandboxView';
import { SetupGuideView } from './components/SetupGuideView';
import { STEP_1_FILES } from './data/projectFiles';
import { buildZipBytes, triggerFileDownload } from './lib/zipExport';

type WorkspaceTab = 'blueprint' | 'files' | 'sandbox' | 'setup';

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'files', label: 'Backend Files' },
  { id: 'sandbox', label: 'API Sandbox' },
  { id: 'setup', label: 'Setup Guide' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('blueprint');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('backend/main.py');

  function handleOpenFile(path: string) {
    setSelectedFilePath(path);
    setActiveTab('files');
  }

  function handleDownloadBundle() {
    const zipBytes = buildZipBytes(
      STEP_1_FILES.map((file) => ({
        path: file.path,
        content: file.content,
      })),
    );
    const buffer = zipBytes.buffer.slice(
      zipBytes.byteOffset,
      zipBytes.byteOffset + zipBytes.byteLength,
    ) as ArrayBuffer;
    triggerFileDownload(
      'cafe-express-step1-backend.zip',
      buffer,
      'application/zip',
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-zone top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 md:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('blueprint');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            CAFE Workbench
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-emerald-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleDownloadBundle}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Backend
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile sections"
          className="grid grid-cols-4 gap-1 border-t border-slate-100 px-2 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-md px-1.5 py-1.5 text-center text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {activeTab === 'blueprint' && (
          <BlueprintView
            onOpenFile={handleOpenFile}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'files' && (
          <BackendFilesView
            selectedPath={selectedFilePath}
            onSelectPath={setSelectedFilePath}
          />
        )}
        {activeTab === 'sandbox' && <ApiSandboxView />}
        {activeTab === 'setup' && <SetupGuideView />}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>CAFE: Canteen Automated Food Express · Step 1 FastAPI Backend</p>
          <p>Confirm in chat to proceed to Step 2 (Flutter screens)</p>
        </div>
      </footer>
    </div>
  );
}
