import React, { useState, useEffect } from 'react';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import Papa from 'papaparse';
import Markdown from 'react-markdown';
import { FileSpreadsheet, FileCode2, Table, Upload, Loader2, Copy, Check, Sparkles, Clock, Trash2, Wand2, RotateCcw, Download, MessageSquare, Send, ChevronDown } from 'lucide-react';
import { cn } from './lib/utils';
import * as XLSX from 'xlsx';
import { Starfield } from './components/Starfield';

interface HistoryItem {
  id: string;
  type: 'python' | 'excel';
  prompt: string;
  timestamp: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const TechEIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M6 4v16" />
    <path d="M6 4h8l3 3" />
    <circle cx="17" cy="7" r="1.5" fill="currentColor" stroke="none" />
    <path d="M6 12h5l2 2" />
    <circle cx="13" cy="14" r="1.5" fill="currentColor" stroke="none" />
    <path d="M6 20h8l3-3" />
    <circle cx="17" cy="17" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [introState, setIntroState] = useState<'initial' | 'showAction' | 'fading' | 'done'>('initial');
  const greeting = React.useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return '早上好';
    if (hour >= 12 && hour < 14) return '中午好';
    if (hour >= 14 && hour < 18) return '下午好';
    return '晚上好';
  }, []);

  useEffect(() => {
    const timer1 = setTimeout(() => setIntroState('showAction'), 1500);
    return () => clearTimeout(timer1);
  }, []);

  const handleStartApp = () => {
    setIntroState('fading');
    setTimeout(() => setIntroState('done'), 1000);
  };

  const [activeTab, setActiveTab] = useState<'chat' | 'python' | 'excel' | 'smart'>('chat');
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [modelMode, setModelMode] = useState<'pro' | 'thinking' | 'fast'>('pro');
  
  // Data Preview State
  const [originalData, setOriginalData] = useState<any[]>([]);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  
  // Smart Table State
  const [tablePrompt, setTablePrompt] = useState('');
  const [isProcessingTable, setIsProcessingTable] = useState(false);
  
  // AI State
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatScrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatting]);

  // History State
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('prompt_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    localStorage.setItem('prompt_history', JSON.stringify(history));
  }, [history]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.data.length > 0) {
          const previewData = results.data.slice(0, 500); // Preview up to 500 rows
          setCsvHeaders(Object.keys(results.data[0] as object));
          setOriginalData(previewData);
          setCsvData(previewData);
          setActiveTab('smart');
        }
      }
    });
    e.target.value = ''; // Reset input
  };

  const handleExcelToCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      
      // Add BOM to ensure Excel opens the CSV with correct UTF-8 encoding
      const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.name.replace(/\.[^/.]+$/, "") + '.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(error);
      alert('Excel 转换失败，请检查文件格式或内容。');
    }
    
    e.target.value = ''; // Reset input
  };

  const handleSmartTable = async () => {
    if (!tablePrompt.trim() || csvData.length === 0) return;
    setIsProcessingTable(true);
    try {
      const sampleData = csvData.slice(0, 3);
      const promptText = `
        Columns: ${csvHeaders.join(', ')}
        Sample Data: ${JSON.stringify(sampleData)}
        User Request: ${tablePrompt}
      `;
      
      const result = await ai.models.generateContent({
        model: modelMode === 'fast' ? 'gemini-3-flash-preview' : 'gemini-3.1-pro-preview',
        contents: promptText,
        config: {
          systemInstruction: `You are a JavaScript data processing expert.
You are writing the body of a JS function: \`function(data) { ... }\`.
The input \`data\` is an array of objects representing a CSV table.
Modify the \`data\` array based on the user's request and \`return\` the new array.

Rules:
1. To highlight a cell, add a \`_highlights\` object to the row. Example: \`row._highlights = { ...row._highlights, 'ColumnName': 'yellow' }\`.
2. CSV values are strings. Use Number() for numeric comparisons. Handle empty strings carefully.
3. You can filter rows, modify values, or add highlights.
4. Return ONLY valid raw JavaScript code. DO NOT wrap in markdown \`\`\`. DO NOT include explanations.`,
          temperature: 0.1,
          ...(modelMode !== 'fast' && { thinkingConfig: { thinkingLevel: modelMode === 'thinking' ? ThinkingLevel.HIGH : ThinkingLevel.LOW } })
        }
      });

      let code = result.text || '';
      code = code.replace(/^```(javascript|js)?\s*/i, '').replace(/```\s*$/i, '').trim();
      
      const processor = new Function('data', code);
      const dataCopy = JSON.parse(JSON.stringify(csvData));
      const newData = processor(dataCopy);
      
      if (Array.isArray(newData)) {
        setCsvData(newData);
        setTablePrompt('');
      } else {
        throw new Error("Generated code did not return an array.");
      }
    } catch (error) {
      console.error("Smart table error:", error);
      alert("执行失败，请尝试换一种描述方式或检查数据格式。");
    } finally {
      setIsProcessingTable(false);
    }
  };

  const generateScript = async (type: 'python' | 'excel') => {
    if (!prompt.trim()) return;
    
    const currentPrompt = prompt.trim();
    
    setHistory(prev => {
      const filtered = prev.filter(item => item.prompt !== currentPrompt);
      return [{
        id: Date.now().toString(),
        type,
        prompt: currentPrompt,
        timestamp: Date.now()
      }, ...filtered].slice(0, 30);
    });
    
    setIsGenerating(true);
    setResponse('');
    
    try {
      let systemInstruction = '';
      if (type === 'python') {
        systemInstruction = `You are a Senior Data Engineer. Generate Python pandas code to preprocess, clean, and merge datasets based on the user's request. 
        Focus on robust data handling, denoising, and structured output. 
        Provide ONLY the Python code block and brief, clear comments explaining the steps. Do not include conversational filler.
        If the user provides column names, use them exactly. Please respond in Chinese.`;
      } else {
        systemInstruction = `You are an Advanced Excel Expert. Generate complex Excel formulas (like XLOOKUP, INDEX/MATCH, FILTER, UNIQUE) based on the user's request for cross-table matching and data cleaning.
        Provide ONLY the Excel formula block and brief, clear comments explaining how it works. Do not include conversational filler. Please respond in Chinese.`;
      }

      const contextPrompt = csvHeaders.length > 0 
        ? `Context: The user has uploaded a dataset with the following columns: ${csvHeaders.join(', ')}.\n\nRequest: ${prompt}`
        : prompt;

      const result = await ai.models.generateContent({
        model: modelMode === 'fast' ? 'gemini-3-flash-preview' : 'gemini-3.1-pro-preview',
        contents: contextPrompt,
        config: {
          systemInstruction,
          temperature: 0.2,
          ...(modelMode !== 'fast' && { thinkingConfig: { thinkingLevel: modelMode === 'thinking' ? ThinkingLevel.HIGH : ThinkingLevel.LOW } })
        }
      });
      
      setResponse(result.text || 'No response generated.');
    } catch (error) {
      console.error(error);
      setResponse('Error generating response. Please check your API key and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatting) return;
    
    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: Date.now()
    };
    
    setChatMessages(prev => [...prev, newUserMsg]);
    setChatInput('');
    setIsChatting(true);
    
    try {
      const sampleData = csvData.slice(0, 3);
      const systemInstruction = `You are an AI Data Assistant integrated into a data processing IDE.
The user has uploaded a CSV dataset.
Columns: ${csvHeaders.join(', ')}
Sample Data: ${JSON.stringify(sampleData)}

Help the user analyze the data, write Python pandas scripts, Excel formulas, or answer general data questions.
Respond in Chinese. Use markdown for code blocks.`;

      const historyContext = chatMessages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n\n');
      const promptText = `${historyContext}\n\nUser: ${newUserMsg.content}\n\nAssistant:`;

      const result = await ai.models.generateContent({
        model: modelMode === 'fast' ? 'gemini-3-flash-preview' : 'gemini-3.1-pro-preview',
        contents: promptText,
        config: {
          systemInstruction,
          temperature: 0.3,
          ...(modelMode !== 'fast' && { thinkingConfig: { thinkingLevel: modelMode === 'thinking' ? ThinkingLevel.HIGH : ThinkingLevel.LOW } })
        }
      });

      const newAssistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.text || 'No response.',
        timestamp: Date.now()
      };
      
      setChatMessages(prev => [...prev, newAssistantMsg]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '抱歉，生成回复时出错，请重试。',
        timestamp: Date.now()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsChatting(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const showChatPanel = csvHeaders.length > 0;

  return (
    <div className="min-h-screen bg-[#050510] text-slate-100 font-sans flex flex-col relative overflow-hidden">
      <Starfield />
      
      {/* Intro Overlay */}
      {introState !== 'done' && (
        <div className={cn(
          "absolute inset-0 z-50 flex flex-col items-center justify-center transition-opacity duration-1000",
          introState === 'fading' ? "opacity-0" : "opacity-100"
        )}>
          <h1 className="text-3xl md:text-5xl font-light tracking-wider text-indigo-100 text-center px-4">
            {greeting}，欢迎来到数据处理中枢
          </h1>
          <button 
            onClick={handleStartApp}
            className={cn(
              "text-xl text-indigo-300 hover:text-white mt-12 px-8 py-3 rounded-full border border-indigo-500/30 hover:border-indigo-400/60 bg-indigo-900/20 hover:bg-indigo-800/40 backdrop-blur-sm transition-all duration-1000 transform flex items-center gap-3 cursor-pointer shadow-[0_0_15px_rgba(99,102,241,0.2)] hover:shadow-[0_0_25px_rgba(99,102,241,0.4)]",
              introState === 'initial' ? "opacity-0 translate-y-4 pointer-events-none" : "opacity-100 translate-y-0"
            )}
          >
            开始数据处理 <Sparkles className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className={cn(
        "relative z-10 flex flex-col h-screen transition-opacity duration-1000",
        introState === 'initial' || introState === 'showAction' ? "opacity-0 pointer-events-none" : "opacity-100"
      )}>
        {/* Header */}
        <header className="bg-[#0f1123]/80 backdrop-blur-md border-b border-indigo-500/30 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-lg shadow-[0_0_15px_rgba(99,102,241,0.5)] border border-indigo-400/50">
              <TechEIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold leading-tight flex items-baseline gap-2 text-white">
                数据处理中枢
                <span className="text-sm font-normal text-indigo-300 tracking-wide hidden sm:inline-block">· 智能驱动海量数据清洗与重构</span>
              </h1>
              <p className="text-xs text-indigo-400/80 mt-0.5">AI 驱动的预处理与清洗平台</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <label className="cursor-pointer bg-emerald-900/40 hover:bg-emerald-800/60 text-emerald-300 border border-emerald-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 shadow-[0_0_10px_rgba(16,185,129,0.2)]" title="选择 Excel 文件，自动转换为 CSV 并下载">
              <Download className="w-4 h-4" />
              Excel 转 CSV
              <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleExcelToCsv} />
            </label>
            <label className="cursor-pointer bg-indigo-900/40 hover:bg-indigo-800/60 text-indigo-300 border border-indigo-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 shadow-[0_0_10px_rgba(99,102,241,0.2)]">
              <Upload className="w-4 h-4" />
              {fileName ? '更换数据集' : '上传 CSV'}
              <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 md:p-6 flex h-[calc(100vh-4.5rem)] overflow-hidden relative">
          
          {/* Main Panel: Data Table */}
          <div className="flex-1 bg-[#0f1123]/60 backdrop-blur-xl border border-indigo-500/20 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col min-w-0">
            <div className="p-4 border-b border-indigo-500/20 bg-[#1a1d36]/50 flex flex-col gap-3 shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-indigo-100 flex items-center gap-2">
                  <Table className="w-4 h-4 text-indigo-400" />
                  {fileName || '未上传数据集'}
                </h2>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCsvData(originalData)}
                    disabled={csvData === originalData || originalData.length === 0}
                    className="text-xs flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    恢复原始数据
                  </button>
                  {csvHeaders.length > 0 && (
                    <span className="text-xs text-indigo-400/70">当前显示 {csvData.length} 行</span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto p-0 custom-scrollbar">
              {csvHeaders.length > 0 ? (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-indigo-300 uppercase bg-[#1a1d36]/80 sticky top-0 shadow-sm z-10 backdrop-blur-md">
                    <tr>
                      {csvHeaders.map((header, i) => (
                        <th key={i} className="px-4 py-3 font-medium whitespace-nowrap border-b border-indigo-500/20">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvData.map((row, i) => (
                      <tr key={i} className="border-b border-indigo-500/10 hover:bg-indigo-500/10 transition-colors">
                        {csvHeaders.map((header, j) => (
                          <td key={j} className={cn(
                            "px-4 py-2 whitespace-nowrap text-slate-300 max-w-[200px] truncate",
                            row._highlights?.[header] === 'yellow' && "bg-yellow-500/20 text-yellow-200 font-medium"
                          )} title={row[header]}>
                            {row[header]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-indigo-500/50 p-8 text-center">
                  <Table className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-sm text-indigo-400/60">上传 CSV 文件以预览数据，并为 AI 提供精准的字段上下文。</p>
                </div>
              )}
            </div>
          </div>

          {/* Floating AI Panel */}
          <div className={cn(
            "absolute bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex flex-col bg-[#0f1123]/80 backdrop-blur-2xl border border-indigo-500/30 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.6)] overflow-hidden transition-all duration-300 ease-in-out",
            isPanelOpen ? "w-[380px] h-[600px] max-h-[calc(100vh-120px)] opacity-100 translate-y-0" : "w-[60px] h-[60px] opacity-0 translate-y-4 pointer-events-none"
          )}>
            
            {/* Panel Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-indigo-500/20 bg-[#1a1d36]/80 shrink-0">
              <div className="flex items-center gap-2 text-indigo-200 font-medium text-sm">
                <Wand2 className="w-4 h-4 text-indigo-400" /> AI 数据助手
              </div>
              <div className="flex items-center gap-2">
                <select 
                  value={modelMode}
                  onChange={(e) => setModelMode(e.target.value as any)}
                  className="bg-[#0f1123] border border-indigo-500/30 text-indigo-300 text-xs rounded px-2 py-1 outline-none focus:border-indigo-400 cursor-pointer appearance-none pr-6 relative"
                  style={{ backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23818cf8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 4px center', backgroundSize: '12px' }}
                >
                  <option value="pro">Pro</option>
                  <option value="thinking">Thinking</option>
                  <option value="fast">Fast</option>
                </select>
                <button onClick={() => setIsPanelOpen(false)} className="text-indigo-400 hover:text-white transition-colors p-1 rounded-md hover:bg-indigo-500/20">
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-indigo-500/20 bg-[#1a1d36]/50 shrink-0">
              <button onClick={() => setActiveTab('chat')} className={cn("flex-1 py-2.5 text-xs font-medium text-center border-b-2 transition-colors flex items-center justify-center gap-1.5", activeTab === 'chat' ? "border-blue-400 text-blue-300 bg-blue-500/10" : "border-transparent text-indigo-400/60 hover:text-indigo-300 hover:bg-indigo-500/5")}>
                <MessageSquare className="w-3.5 h-3.5" /> 助手
              </button>
              <button onClick={() => setActiveTab('python')} className={cn("flex-1 py-2.5 text-xs font-medium text-center border-b-2 transition-colors flex items-center justify-center gap-1.5", activeTab === 'python' ? "border-indigo-400 text-indigo-300 bg-indigo-500/10" : "border-transparent text-indigo-400/60 hover:text-indigo-300 hover:bg-indigo-500/5")}>
                <FileCode2 className="w-3.5 h-3.5" /> Python
              </button>
              <button onClick={() => setActiveTab('excel')} className={cn("flex-1 py-2.5 text-xs font-medium text-center border-b-2 transition-colors flex items-center justify-center gap-1.5", activeTab === 'excel' ? "border-emerald-400 text-emerald-300 bg-emerald-500/10" : "border-transparent text-indigo-400/60 hover:text-indigo-300 hover:bg-indigo-500/5")}>
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button onClick={() => setActiveTab('smart')} className={cn("flex-1 py-2.5 text-xs font-medium text-center border-b-2 transition-colors flex items-center justify-center gap-1.5", activeTab === 'smart' ? "border-purple-400 text-purple-300 bg-purple-500/10" : "border-transparent text-indigo-400/60 hover:text-indigo-300 hover:bg-indigo-500/5")}>
                <Table className="w-3.5 h-3.5" /> 智能表格
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden flex flex-col relative">
              
              {/* Chat Content */}
              {activeTab === 'chat' && (
                <div className="flex flex-col h-full absolute inset-0">
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-transparent scroll-smooth custom-scrollbar" ref={chatScrollRef}>
                    {chatMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-indigo-400/60 text-center space-y-3">
                        <div className="bg-indigo-500/20 p-4 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.3)]">
                          <Wand2 className="w-8 h-8 text-indigo-300" />
                        </div>
                        <div className="space-y-2">
                          <p className="text-base font-medium text-indigo-200">我是您的 AI 数据助手</p>
                          <p className="text-sm text-indigo-400/60 leading-relaxed max-w-[250px]">
                            您可以问我关于数据集的任何问题，或者让我帮您编写处理脚本。
                          </p>
                        </div>
                      </div>
                    ) : (
                      chatMessages.map(msg => (
                        <div key={msg.id} className={cn("flex flex-col max-w-[90%]", msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn(
                            "px-4 py-3 rounded-2xl text-sm shadow-md", 
                            msg.role === 'user' 
                              ? "bg-indigo-600 text-white rounded-br-sm shadow-indigo-500/20" 
                              : "bg-[#1a1d36]/80 border border-indigo-500/30 text-slate-200 rounded-bl-sm"
                          )}>
                            {msg.role === 'user' ? (
                              <div className="whitespace-pre-wrap">{msg.content}</div>
                            ) : (
                              <div className="prose prose-sm prose-invert max-w-none prose-pre:bg-[#0a0c1a] prose-pre:text-slate-300 prose-pre:p-3 prose-pre:rounded-lg prose-p:leading-relaxed prose-pre:border prose-pre:border-indigo-500/20">
                                <Markdown>{msg.content}</Markdown>
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] text-indigo-400/50 mt-1 px-1">
                            {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                      ))
                    )}
                    {isChatting && (
                      <div className="flex flex-col max-w-[90%] mr-auto items-start">
                        <div className="px-4 py-3 rounded-2xl bg-[#1a1d36]/80 border border-indigo-500/30 text-slate-200 rounded-bl-sm shadow-md flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                          <span className="text-xs text-indigo-300">AI 正在思考...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 border-t border-indigo-500/20 bg-[#1a1d36]/50 shrink-0">
                    <div className="relative flex items-end gap-2 bg-[#0a0c1a]/80 border border-indigo-500/30 rounded-xl p-2 focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-400 transition-all shadow-inner">
                      <textarea
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        placeholder="输入您的问题或需求 (Shift+Enter 换行)"
                        className="flex-1 max-h-32 min-h-[40px] bg-transparent border-none focus:ring-0 resize-none py-2 px-2 text-sm text-slate-200 placeholder:text-indigo-400/50"
                        rows={1}
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!chatInput.trim() || isChatting}
                        className="p-2.5 mb-0.5 mr-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.4)]"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Smart Table Content */}
              {activeTab === 'smart' && (
                <div className="flex flex-col h-full absolute inset-0 p-4 gap-4">
                  <div className="text-sm text-indigo-300/80 leading-relaxed bg-purple-500/10 p-4 rounded-lg border border-purple-500/20">
                    <h4 className="font-medium text-purple-300 mb-2 flex items-center gap-2"><Sparkles className="w-4 h-4"/> 智能表格操作</h4>
                    输入操作指令，AI 将自动处理左侧表格。<br/>
                    例如：<span className="text-indigo-200 font-medium">将空白单元格标黄</span>，或 <span className="text-indigo-200 font-medium">筛选大于6的数据</span>
                  </div>
                  <textarea
                    value={tablePrompt}
                    onChange={(e) => setTablePrompt(e.target.value)}
                    placeholder="输入操作指令..."
                    className="flex-1 p-4 text-sm border border-indigo-500/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none bg-[#0a0c1a]/80 text-slate-200 placeholder:text-indigo-400/50 shadow-inner custom-scrollbar"
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSmartTable()}
                  />
                  <button
                    onClick={handleSmartTable}
                    disabled={!tablePrompt.trim() || isProcessingTable || csvData.length === 0}
                    className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                  >
                    {isProcessingTable ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                    智能执行
                  </button>
                </div>
              )}

              {/* Python & Excel Content */}
              {(activeTab === 'python' || activeTab === 'excel') && (
                <div className="flex flex-col h-full absolute inset-0 p-4 gap-4">
                  {response ? (
                    <div className="flex flex-col h-full bg-[#0a0c1a]/80 border border-indigo-500/30 rounded-xl overflow-hidden shadow-inner">
                      <div className="flex items-center justify-between p-3 border-b border-indigo-500/20 bg-[#1a1d36]/80 shrink-0">
                         <button onClick={() => setResponse('')} className="text-sm text-indigo-300 hover:text-indigo-100 flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-indigo-500/20 transition-colors">
                           <RotateCcw className="w-4 h-4"/> 返回编辑
                         </button>
                         <button onClick={copyToClipboard} className="text-sm text-indigo-300 hover:text-indigo-100 flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-indigo-500/20 transition-colors">
                           {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />} 复制
                         </button>
                      </div>
                      <div className="flex-1 overflow-auto p-4 prose prose-sm prose-invert max-w-none prose-pre:bg-transparent prose-pre:p-0 prose-pre:m-0 custom-scrollbar">
                        <Markdown>{response}</Markdown>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className={cn("text-sm leading-relaxed p-4 rounded-lg border", activeTab === 'python' ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-300/80" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-300/80")}>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className={cn("font-medium flex items-center gap-2", activeTab === 'python' ? "text-indigo-300" : "text-emerald-300")}>
                            {activeTab === 'python' ? <FileCode2 className="w-4 h-4"/> : <FileSpreadsheet className="w-4 h-4"/>}
                            {activeTab === 'python' ? 'Python 脚本生成' : 'Excel 公式生成'}
                          </h4>
                          <button onClick={() => setShowHistory(!showHistory)} className={cn("flex items-center gap-1.5 hover:text-white transition-colors px-2 py-1 rounded-md hover:bg-white/5", showHistory && "text-white bg-white/5")}>
                            <Clock className="w-4 h-4" /> 历史记录
                          </button>
                        </div>
                        <span>{activeTab === 'python' ? '描述数据清洗、合并或去噪需求，AI 将为您生成可执行的 Python pandas 代码。' : '描述跨表匹配或数据清理需求，AI 将为您生成复杂的 Excel 公式（如 XLOOKUP 等）。'}</span>
                      </div>
                      
                      {showHistory ? (
                        <div className="flex-1 overflow-y-auto border border-indigo-500/30 rounded-xl bg-[#0a0c1a]/80 p-3 space-y-2 custom-scrollbar shadow-inner">
                          {history.filter(h => h.type === activeTab).length === 0 ? (
                            <div className="h-full flex items-center justify-center text-indigo-400/50 text-sm py-8">暂无历史记录</div>
                          ) : (
                            history.filter(h => h.type === activeTab).map(item => (
                              <div key={item.id} className="bg-[#1a1d36]/80 p-3 rounded-lg border border-indigo-500/20 shadow-sm hover:border-indigo-400 cursor-pointer transition-colors group" onClick={() => { setPrompt(item.prompt); setShowHistory(false); }}>
                                <div className="text-sm text-slate-200 line-clamp-2">{item.prompt}</div>
                                <div className="flex items-center justify-between mt-3">
                                  <span className="text-xs text-indigo-400/50">{new Date(item.timestamp).toLocaleString()}</span>
                                  <button onClick={(e) => { e.stopPropagation(); setHistory(prev => prev.filter(h => h.id !== item.id)); }} className="text-indigo-400/50 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-500/10" title="删除记录">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        <textarea
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          placeholder={activeTab === 'python' ? "例如：'将 sales_data 和 user_data 按 user_id 合并，并清理缺失值...'" : "例如：'我需要一个公式，根据 A 列的值在另一个表中查找对应的数据...'"}
                          className="flex-1 p-4 text-sm border border-indigo-500/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none bg-[#0a0c1a]/80 text-slate-200 placeholder:text-indigo-400/50 shadow-inner custom-scrollbar"
                        />
                      )}
                      
                      {!showHistory && (
                        <button
                          onClick={() => generateScript(activeTab as 'python' | 'excel')}
                          disabled={!prompt.trim() || isGenerating}
                          className={cn(
                            "text-white px-4 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shrink-0 shadow-lg",
                            activeTab === 'python' ? "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/40" : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/40"
                          )}
                        >
                          {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                          {activeTab === 'python' ? '生成 Python 代码' : '生成 Excel 公式'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Floating Toggle Button */}
          <button 
            onClick={() => setIsPanelOpen(true)}
            className={cn(
              "absolute bottom-4 right-4 md:bottom-6 md:right-6 z-40 w-14 h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-[0_0_30px_rgba(99,102,241,0.5)] flex items-center justify-center transition-all duration-300 ease-in-out hover:scale-105",
              isPanelOpen ? "opacity-0 scale-90 pointer-events-none" : "opacity-100 scale-100"
            )}
            title="打开 AI 数据助手"
          >
            <Wand2 className="w-6 h-6" />
          </button>
        </main>
      </div>
    </div>
  );
}
