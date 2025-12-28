import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface TerminalOutputProps {
  logs: LogEntry[];
}

const TerminalOutput: React.FC<TerminalOutputProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-[#1e1e1e] rounded-lg overflow-hidden border border-gray-700 flex flex-col h-full shadow-2xl">
      <div className="bg-[#2d2d2d] px-4 py-2 flex items-center justify-between border-b border-gray-700">
        <div className="flex gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
        </div>
        <span className="text-gray-400 text-xs font-mono">Server Logs / Response Output</span>
      </div>
      
      <div className="p-4 overflow-y-auto flex-1 font-mono text-sm space-y-4 h-[600px]">
        {logs.length === 0 && (
          <div className="text-gray-500 italic">Waiting for requests...</div>
        )}
        
        {logs.map((log) => (
          <div key={log.id} className="animate-fade-in">
            <div className="flex items-center gap-2 mb-1 opacity-70">
              <span className="text-blue-400">[{log.timestamp}]</span>
              <span className={`uppercase font-bold text-xs px-1.5 py-0.5 rounded 
                ${log.type === 'request' ? 'bg-purple-900 text-purple-200' : 
                  log.type === 'error' ? 'bg-red-900 text-red-200' : 
                  log.type === 'response' ? 'bg-green-900 text-green-200' : 'bg-gray-700'}`}>
                {log.type}
              </span>
              <span className="text-yellow-200">{log.method}</span>
              <span className="text-white">{log.endpoint}</span>
            </div>
            <pre className={`p-3 rounded overflow-x-auto border-l-2 
              ${log.type === 'error' ? 'bg-red-900/10 border-red-500 text-red-300' : 'bg-black/30 border-gray-600 text-gray-300'}`}>
              {JSON.stringify(log.data, null, 2)}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default TerminalOutput;