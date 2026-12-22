import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface CodeViewerPanelProps {
  scriptContent: string;
  gameName: string;
}

export const CodeViewerPanel: React.FC<CodeViewerPanelProps> = ({ scriptContent, gameName }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const lines = scriptContent.split('\n');
    let braceBalance = 0;
    let parenBalance = 0;
    for (const ch of scriptContent) {
      if (ch === '{') braceBalance++;
      else if (ch === '}') braceBalance--;
      else if (ch === '(') parenBalance++;
      else if (ch === ')') parenBalance--;
    }
    return {
      lines,
      lineCount: lines.length,
      sizeKb: (new Blob([scriptContent]).size / 1024).toFixed(1),
      isBalanced: braceBalance === 0 && parenBalance === 0,
      braceBalance,
      parenBalance,
    };
  }, [scriptContent]);

  const filteredLines = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) {
      return stats.lines.map((text, idx) => ({ lineNumber: idx + 1, text }));
    }
    return stats.lines
      .map((text, idx) => ({ lineNumber: idx + 1, text }))
      .filter((item) => item.text.toLowerCase().includes(q));
  }, [stats.lines, searchTerm]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scriptContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    const blob = new Blob(['\uFEFF' + scriptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (gameName || 'Install').replace(/[^a-z0-9]/gi, '_');
    a.download = `Install_${safeName}.ps1`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getLineClass = (line: string) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('<#') || trimmed.startsWith('#>') || trimmed.startsWith('====')) {
      return 'text-[#6A8A62] italic';
    }
    if (trimmed.startsWith('<') && trimmed.endsWith('>')) {
      return 'text-[#7CC4FA]';
    }
    if (trimmed.startsWith('function ') || trimmed.startsWith('if ') || trimmed.startsWith('foreach ') || trimmed.startsWith('try ') || trimmed.startsWith('catch')) {
      return 'text-[#E6C77A]';
    }
    return 'text-[#DCE5D7]';
  };

  return (
    <div className="w-full h-full max-w-[920px] max-h-[680px] flex flex-col rounded-xl overflow-hidden border border-[#2C3827] bg-[#0B0F0A] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.75)]">
      {/* Code Viewer Header */}
      <div className="px-4 py-2.5 bg-[#10160F] border-b border-[#273522] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3E4B37]" />
            <span className="text-xs font-mono font-bold text-[#F5F7F2]">Install.ps1</span>
          </div>
          <span className="text-[10px] font-mono text-[#8FA185] px-2 py-0.5 rounded bg-[#172115] border border-[#273522]">
            {stats.lineCount} riadkov • {stats.sizeKb} KB
          </span>
          {stats.isBalanced ? (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-2 py-0.5 rounded">
              <CheckCircle2 size={11} />
              <span>Syntax OK</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-950/40 border border-amber-700/50 px-2 py-0.5 rounded">
              <AlertTriangle size={11} />
              <span>Zátvorky: {`{${stats.braceBalance}} (${stats.parenBalance})`}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6F8267]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Hľadať v kóde..."
              className="bg-[#0B0F0A] border border-[#2C3B26] focus:border-[#6C855E] rounded-md pl-7 pr-2.5 py-1 text-[11px] text-[#F5F7F2] placeholder-[#5A6D51] focus:outline-none w-[160px] sm:w-[200px] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-md bg-[#1B2518] hover:bg-[#2A3B25] border border-[#3E4B37] text-[#F5F7F2] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            <span>{copied ? 'Skopírované' : 'Kopírovať'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-md bg-[#3E4B37] hover:bg-[#4D6343] text-[#F5F7F2] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={12} />
            <span>.PS1</span>
          </button>
        </div>
      </div>

      {/* Code Lines */}
      <div className="flex-1 overflow-auto p-3 font-mono text-[11px] leading-[1.55] custom-scrollbar select-text bg-[#080B07]">
        {filteredLines.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[#6F8267] text-xs italic">
            Žiadne riadky nezodpovedajú hľadaniu „{searchTerm}“.
          </div>
        ) : (
          <table className="w-full border-collapse">
            <tbody>
              {filteredLines.map((item) => (
                <tr key={item.lineNumber} className="hover:bg-[#162014]/60">
                  <td className="pr-3 pl-1 text-right text-[#495B42] select-none w-[44px] align-top border-r border-[#1C2619]">
                    {item.lineNumber}
                  </td>
                  <td className={`pl-3 whitespace-pre ${getLineClass(item.text)}`}>
                    {item.text || ' '}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
