import React from 'react';
import { X, Book, Layers, Trash2, ChevronRight } from 'lucide-react';
import { VocabularyItem } from '../types';

type Tab = 'dictionary' | 'vocabulary';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  
  // Data for Dictionary
  loading: boolean;
  lookupData: VocabularyItem | null;
  error: string | null;
  
  // Data for Vocabulary
  vocabList: VocabularyItem[];
  onRemoveVocab: (word: string) => void;
}

const TranslationSidebar: React.FC<Props> = ({ 
  isOpen, onClose, activeTab, setActiveTab,
  loading, lookupData, error,
  vocabList, onRemoveVocab
}) => {
  
  if (!isOpen) return null;

  const getStatusColor = (count: number) => {
    if (count < 3) return "bg-rose-400";
    if (count < 7) return "bg-amber-400";
    return "bg-emerald-400";
  };

  return (
    <div className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-2xl z-[80] transform transition-transform duration-300 ease-in-out flex flex-col font-sans border-l border-gray-100">
      
      {/* Header Tabs */}
      <div className="flex items-center justify-between px-2 pt-2 pb-0 border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex gap-6 px-4">
          <button 
            onClick={() => setActiveTab('dictionary')}
            className={`pb-3 text-sm font-medium transition-all relative ${activeTab === 'dictionary' ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
          >
            Dictionary
            {activeTab === 'dictionary' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gray-900 rounded-full"></span>}
          </button>
          <button 
            onClick={() => setActiveTab('vocabulary')}
            className={`pb-3 text-sm font-medium transition-all relative ${activeTab === 'vocabulary' ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
          >
            Vocabulary
            {activeTab === 'vocabulary' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gray-900 rounded-full"></span>}
          </button>
        </div>
        <button onClick={onClose} className="p-2 mb-1 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scroll bg-white">
        
        {/* === TAB: DICTIONARY === */}
        {activeTab === 'dictionary' && (
          <div className="p-8 h-full flex flex-col">
            {loading ? (
              <div className="flex flex-col items-center justify-center mt-20 space-y-4 text-gray-300 animate-pulse">
                <Book size={32} />
                <p className="text-sm font-medium">Translating...</p>
              </div>
            ) : error ? (
              <div className="mt-10 p-4 bg-red-50 text-red-600 rounded-lg text-sm text-center">
                {error}
              </div>
            ) : !lookupData ? (
              <div className="flex flex-col items-center justify-center h-3/4 text-gray-300 text-center">
                <Book size={48} strokeWidth={1.5} className="mb-4 opacity-50" />
                <p className="text-sm">Select text to translate</p>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-right-2 duration-300">
                <h2 className="text-4xl font-serif font-bold text-gray-900 tracking-tight mb-6">
                  {lookupData.word}
                </h2>

                <div className="space-y-8">
                  <div>
                    <p className="text-lg text-gray-700 leading-relaxed font-medium">
                      {lookupData.definition}
                    </p>
                    {(lookupData.translation || lookupData.isSentence) && (
                      <p className="text-lg text-gray-500 mt-2 font-normal">
                        {lookupData.translation}
                      </p>
                    )}
                  </div>

                  {lookupData.example && (
                     <div className="pl-4 border-l-2 border-indigo-500 py-1">
                       <p className="text-gray-600 italic leading-relaxed">
                         "{lookupData.example}"
                       </p>
                     </div>
                  )}
                  
                  <div className="pt-8 mt-4 border-t border-gray-50 flex items-center gap-2 text-xs text-gray-300 uppercase tracking-widest font-semibold">
                     <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                     Saved to Vocabulary
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* === TAB: VOCABULARY === */}
        {activeTab === 'vocabulary' && (
          <div className="p-0">
            {vocabList.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-64 text-gray-300 text-center mt-20">
                 <Layers size={48} strokeWidth={1.5} className="mb-4 opacity-50" />
                 <p>No words yet</p>
               </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {vocabList.sort((a,b) => b.lastReviewDate - a.lastReviewDate).map((item, idx) => {
                  const statusColor = getStatusColor(item.lookupCount);
                  return (
                    <details key={idx} className="group open:bg-gray-50/50 transition-colors">
                      <summary className="list-none flex items-center justify-between p-5 cursor-pointer outline-none hover:bg-gray-50">
                        <div className="flex items-center gap-4">
                          <div className={`w-2 h-2 rounded-full shrink-0 ${statusColor}`} title="Review Status"></div>
                          
                          <div className="flex flex-col">
                            <span className="text-base font-semibold text-gray-800">{item.word}</span>
                            <span className="text-xs text-gray-400 truncate max-w-[180px] font-normal group-open:hidden">
                              {item.translation}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-gray-300 transition-transform group-open:rotate-90" />
                      </summary>
                      
                      <div className="px-11 pb-5 pt-0 animate-in slide-in-from-top-1 duration-200">
                        <p className="text-sm text-gray-600 mb-2 leading-relaxed">{item.definition}</p>
                        {item.translation && (
                          <p className="text-sm text-indigo-600 font-medium mb-4">{item.translation}</p>
                        )}
                        <div className="flex items-center justify-between pt-2">
                           <span className="text-[10px] text-gray-400 font-mono">
                             Lookups: {item.lookupCount}
                           </span>
                           <button 
                            onClick={() => onRemoveVocab(item.word)} 
                            className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600 transition-colors px-2 py-1 rounded hover:bg-red-50"
                           >
                             <Trash2 size={12} /> Remove
                           </button>
                        </div>
                      </div>
                    </details>
                  )
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default TranslationSidebar;