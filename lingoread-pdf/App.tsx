import React, { useState, useEffect } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Upload, Book, Maximize, XCircle, ZoomIn, ZoomOut, GraduationCap, Bookmark, BookmarkCheck, Settings } from 'lucide-react';

// Components
import PDFViewer from './components/PDFViewer';
import TranslationSidebar from './components/TranslationSidebar';
import QuizPanel from './components/QuizPanel';
import SettingsModal from './components/SettingsModal';
import Toast, { ToastProps } from './components/Toast';

// Utils
import { VocabularyItem, QuizQuestion } from './types';
import { 
  addOrUpdateVocabulary, 
  getVocabulary, 
  removeVocabulary, 
  getFileId, 
  getBookProgress, 
  saveBookProgress,
  findCachedVocabulary,
  getApiKey
} from './utils/storage';
import { explainWordWithGemini, translateSentence, generateQuizFromText } from './utils/api';

type SidebarTab = 'dictionary' | 'vocabulary';

function App() {
  // State: File & PDF
  const [file, setFile] = useState<File | null>(null);
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  
  // State: Viewer Config
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(2.0); 
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [lastQuizPage, setLastQuizPage] = useState(0); // Tracks the end page of the previous quiz

  // State: UI Sidebars & Modals
  const [sidebarOpen, setSidebarOpen] = useState(false); 
  const [quizPanelOpen, setQuizPanelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('dictionary');
  
  // State: Toast
  const [toast, setToast] = useState<Omit<ToastProps, 'onClose'> | null>(null);

  // State: Data
  const [vocabList, setVocabList] = useState<VocabularyItem[]>([]);
  
  // State: Dictionary/Translation
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupData, setLookupData] = useState<VocabularyItem | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // State: Quiz
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [currentQuizAnswers, setCurrentQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizPromptVisible, setQuizPromptVisible] = useState(false);
  // Store the range used for the generated quiz to display in UI
  const [quizRange, setQuizRange] = useState<{start: number, end: number} | null>(null);
  
  // Initial Load
  useEffect(() => {
    setVocabList(getVocabulary());
  }, []);

  // --- Fix: Fullscreen Sync ---
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // --- Handlers: File & Progress ---
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files[0]) {
      const selectedFile = files[0];
      setFile(selectedFile);
      setPdfDocument(null);
      setQuizPromptVisible(false);
      setQuizQuestions([]);
      setQuizRange(null);
      
      // Load Progress
      const fileId = getFileId(selectedFile);
      const progress = getBookProgress(fileId);
      if (progress) {
        setPageNumber(progress.lastPage);
        setBookmarks(progress.bookmarks || []);
        setLastQuizPage(progress.lastQuizPage || 0);
      } else {
        setPageNumber(1);
        setBookmarks([]);
        setLastQuizPage(0);
      }
    }
  };

  // Save Progress when page or bookmarks change
  useEffect(() => {
    if (file) {
      const fileId = getFileId(file);
      saveBookProgress(fileId, pageNumber, bookmarks, lastQuizPage);
    }
  }, [pageNumber, bookmarks, file, lastQuizPage]);

  const closeFile = () => {
    setFile(null);
    setPdfDocument(null);
    setPageNumber(1);
    setBookmarks([]);
    setLastQuizPage(0);
    setSidebarOpen(false);
    setQuizPanelOpen(false);
    setQuizPromptVisible(false);
    setQuizRange(null);
  };

  const toggleBookmark = () => {
    setBookmarks(prev => {
      if (prev.includes(pageNumber)) {
        return prev.filter(p => p !== pageNumber);
      } else {
        return [...prev, pageNumber].sort((a, b) => a - b);
      }
    });
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 4.0));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  };

  const checkApiKey = () => {
    const key = getApiKey();
    if (!key) {
      showToast(`Please configure your SiliconFlow API Key first.`, "error");
      setSettingsOpen(true);
      return false;
    }
    return true;
  };

  // --- Core: Text Selection & Translation ---
  const handleTextSelection = async (rawText: string) => {
    // 0. Check API Key
    if (!checkApiKey()) return;

    // 1. Open Sidebar
    setQuizPanelOpen(false); // Close quiz if open
    setSidebarOpen(true);
    setActiveTab('dictionary');
    setLookupError(null);
    setLookupData(null);
    
    // 2. Pre-process text
    const text = rawText.trim().replace(/[.,!?;:"'()]+$/, "");
    const isSentence = text.split(/\s+/).length > 3;

    // 3. CACHE CHECK (Only for words)
    if (!isSentence) {
      const cachedItem = findCachedVocabulary(text);
      if (cachedItem) {
         setLookupData(cachedItem);
         // Update usage statistics silently in background
         addOrUpdateVocabulary(text, cachedItem);
         setVocabList(getVocabulary()); // Refresh list
         return; // Skip API call
      }
    }

    setLookupLoading(true);

    if (isSentence) {
      // Sentence Translation
      const translation = await translateSentence(text);
      if (translation && translation.includes("Translation failed")) {
         setLookupError(translation);
      } else {
        const item = addOrUpdateVocabulary(text.substring(0, 30) + "...", {
          definition: "Sentence Translation",
          translation: translation,
          isSentence: true
        });
        setLookupData(item[item.length - 1]);
        setVocabList(item); 
      }
    } else {
      // Word Lookup
      const result = await explainWordWithGemini(text); // Function name kept for compatibility, logic updated

      if (result) {
        const updatedList = addOrUpdateVocabulary(text, {
          definition: result.definition,
          phonetic: result.phonetic,
          example: result.example,
          translation: result.translation,
          isSentence: false
        });
        setVocabList(updatedList);
        setLookupData(updatedList.find(i => i.word.toLowerCase() === text.toLowerCase()) || null);
      } else {
        setLookupError("Definition not found or API Error.");
      }
    }
    setLookupLoading(false);
  };

  // --- Core: Quiz Logic ---
  // Trigger: Show Badge
  useEffect(() => {
    if (file && pdfDocument) {
      // Logic: Show prompt if user has read more than 3 pages since last quiz
      // or if they are just starting and reached page 5.
      // We allow "selecting" quiz at any time via the button, but this badge is a "nudge".
      const pagesSinceLastQuiz = pageNumber - lastQuizPage;
      
      if (pagesSinceLastQuiz >= 3 && !quizLoading && !settingsOpen) {
         if (!quizPanelOpen) {
            setQuizPromptVisible(true);
         }
      } else {
         // Auto-hide if user goes back to reviewed pages to reduce noise
         setQuizPromptVisible(false);
      }
    } 
  }, [pageNumber, lastQuizPage, file, pdfDocument, quizLoading, quizPanelOpen, settingsOpen]);

  const openQuiz = () => {
    if (!checkApiKey()) {
      setQuizPromptVisible(false); 
      return;
    }
    
    // Check if there is new content to quiz
    const pagesSinceLastQuiz = pageNumber - lastQuizPage;
    
    // If the user has advanced, reset the quiz UI to "Start Screen"
    // so they can choose to generate a new quiz for the new range.
    if (pagesSinceLastQuiz > 0) {
        if (quizRange?.end !== pageNumber) {
           // Reset state to show "Generate Quiz" button
           setQuizQuestions([]);
           setQuizSubmitted(false);
           setCurrentQuizAnswers({});
           setQuizRange(null); 
        }
    }

    setSidebarOpen(false); 
    setQuizPanelOpen(true);
    setQuizPromptVisible(false);
  };

  const generateQuiz = async () => {
    if (!checkApiKey()) return;
    if (!file || !pdfDocument) return;
    
    try {
      setQuizLoading(true);
      setQuizQuestions([]);
      setCurrentQuizAnswers({});
      setQuizSubmitted(false);

      // DYNAMIC RANGE LOGIC:
      // Start from the page after the last quiz, up to the current page.
      // Example: Last quiz ended on p8. Current is p10. Range: 9-10.
      let startPage = lastQuizPage + 1;
      let endPage = pageNumber;

      // Edge Case: If user hasn't advanced (or went backward), default to just the current page
      // to ensure something is always generated when they click the button.
      if (startPage > endPage) {
         startPage = endPage;
      }

      let combinedText = "";
      
      for (let i = startPage; i <= endPage; i++) {
        const page = await pdfDocument.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item: any) => 'str' in item)
          .map((item: any) => item.str)
          .join(' ');
        combinedText += pageText + "\n";
      }

      if (!combinedText.trim()) console.warn("No text extracted.");
      const questions = await generateQuizFromText(combinedText);
      
      setQuizQuestions(questions);
      setQuizRange({ start: startPage, end: endPage });
      setLastQuizPage(endPage); // Update progress
      
    } catch (e: any) {
      console.error("Quiz gen failed", e);
      if (e.message?.includes("API Key")) {
        showToast("Invalid API Key. Please check settings.", "error");
      } else {
        showToast("Failed to generate quiz. Please try again.", "error");
      }
    } finally {
      setQuizLoading(false);
    }
  };

  const handleQuizAnswer = (qId: number, optionIdx: number) => {
    setCurrentQuizAnswers(prev => ({...prev, [qId]: optionIdx}));
  };

  const handleResetQuiz = () => {
    setQuizQuestions([]);
    setCurrentQuizAnswers({});
    setQuizSubmitted(false);
    setQuizRange(null);
  };

  const onDocumentLoadSuccess = (pdf: PDFDocumentProxy) => {
    setPdfDocument(pdf);
  };

  const isBookmarked = bookmarks.includes(pageNumber);

  return (
    <div className="h-screen flex flex-col bg-[#f3f4f6] text-gray-900 font-sans">
      
      {/* --- HEADER --- */}
      {!isFullscreen && (
        <header className="h-16 border-b border-gray-200 bg-white shadow-sm flex items-center justify-between px-6 z-50">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-md">
                <span className="text-white font-bold font-serif">L</span>
              </div>
              <h1 className="font-bold text-lg tracking-tight text-gray-800 hidden sm:block">LingoRead</h1>
            </div>

            {/* Global Settings Button (Left Side) */}
            <button 
                onClick={() => setSettingsOpen(true)}
                className="p-2 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors ml-2"
                title="Settings & API Key"
            >
                <Settings size={20} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            {file && (
              <>
                <div className="flex bg-gray-100 rounded-lg p-1 items-center border border-gray-200">
                  <button onClick={handleZoomOut} className="p-2 text-gray-500 hover:text-indigo-600 transition-colors"><ZoomOut size={18} /></button>
                  <span className="text-sm font-bold w-12 text-center text-gray-700 select-none">{Math.round(scale * 100)}%</span>
                  <button onClick={handleZoomIn} className="p-2 text-gray-500 hover:text-indigo-600 transition-colors"><ZoomIn size={18} /></button>
                </div>

                <div className="h-6 w-px bg-gray-300 mx-2 hidden sm:block"></div>
                
                {/* Bookmark Toggle */}
                <button 
                  onClick={toggleBookmark}
                  className={`p-2 rounded-lg transition-colors flex items-center gap-2 ${isBookmarked ? 'bg-amber-50 text-amber-500' : 'hover:bg-gray-100 text-gray-400'}`}
                  title="Bookmark Page"
                >
                  {isBookmarked ? <BookmarkCheck size={20} fill="currentColor" className="opacity-20" /> : <Bookmark size={20} />}
                </button>

                <div className="h-6 w-px bg-gray-300 mx-2 hidden sm:block"></div>

                {/* Toggle Sidebar (Vocabulary) */}
                <button 
                  onClick={() => {
                    setQuizPanelOpen(false);
                    setSidebarOpen(true);
                    setActiveTab('vocabulary');
                  }} 
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${sidebarOpen ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                >
                  <Book size={18} />
                  <span className="hidden sm:inline">Dictionary</span>
                </button>

                {/* Toggle Quiz Panel Manually */}
                <button 
                  onClick={openQuiz} 
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${quizPanelOpen ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                >
                  <GraduationCap size={18} />
                  <span className="hidden sm:inline">Quiz</span>
                </button>

                <button onClick={toggleFullscreen} className="p-2 hover:bg-gray-100 rounded-full text-gray-600">
                  <Maximize size={20} />
                </button>
                <button onClick={closeFile} className="p-2 hover:bg-red-50 text-red-500 rounded-full">
                  <XCircle size={20} />
                </button>
              </>
            )}
          </div>
        </header>
      )}

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 relative overflow-hidden flex justify-center">
        {file ? (
          <PDFViewer 
            file={file}
            scale={scale}
            pageNumber={pageNumber}
            setPageNumber={setPageNumber}
            onDocumentLoadSuccess={onDocumentLoadSuccess}
            onTextSelection={handleTextSelection}
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-300">
            <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 mb-8 w-full max-w-lg relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
               <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-indigo-600 shadow-inner">
                <Upload size={40} />
               </div>
               <h2 className="text-2xl font-bold mb-3 text-gray-800">Start Reading</h2>
               <p className="text-gray-500 mb-8 leading-relaxed">Upload a PDF to experience AI-assisted reading with bilingual translation and smart quizzes.</p>
               <input type="file" accept="application/pdf" onChange={handleFileChange} className="hidden" id="pdf-upload" />
               <label htmlFor="pdf-upload" className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl cursor-pointer transition-all shadow-lg shadow-indigo-200 active:scale-95">Select PDF File</label>
            </div>
            {/* Start Screen Settings Hint */}
            <button onClick={() => setSettingsOpen(true)} className="text-sm text-gray-400 hover:text-indigo-600 flex items-center gap-1.5 transition-colors">
                <Settings size={14} /> Configure API Key
            </button>
          </div>
        )}
      </main>

      {/* --- Quiz Trigger Badge (Bottom Right) --- */}
      {quizPromptVisible && !quizPanelOpen && (
        <button 
          onClick={openQuiz}
          className="fixed bottom-12 right-12 z-[60] bg-indigo-600 hover:bg-indigo-700 text-white w-16 h-16 rounded-2xl shadow-xl shadow-indigo-300/50 flex flex-col items-center justify-center gap-1 transition-all hover:scale-110 active:scale-95 animate-in slide-in-from-bottom-6 duration-500"
          title="Time for a quiz!"
        >
          <div className="relative">
            <GraduationCap size={28} />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Quiz</span>
        </button>
      )}

      {/* --- DEDICATED QUIZ PANEL --- */}
      <QuizPanel 
        isOpen={quizPanelOpen}
        onClose={() => setQuizPanelOpen(false)}
        quizReady={quizQuestions.length > 0}
        quizQuestions={quizQuestions}
        quizLoading={quizLoading}
        quizSubmitted={quizSubmitted}
        currentAnswers={currentQuizAnswers}
        startQuiz={generateQuiz}
        onAnswer={handleQuizAnswer}
        onSubmitQuiz={() => setQuizSubmitted(true)}
        onResetQuiz={handleResetQuiz}
        quizRange={quizRange}
      />

      {/* --- DICTIONARY/VOCAB SIDEBAR --- */}
      <TranslationSidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        
        // Lookup
        loading={lookupLoading}
        lookupData={lookupData}
        error={lookupError}
        
        // Vocab
        vocabList={vocabList}
        onRemoveVocab={(word) => setVocabList(removeVocabulary(word))}
      />

      {/* --- SETTINGS MODAL --- */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* --- TOAST NOTIFICATIONS --- */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

    </div>
  );
}

export default App;