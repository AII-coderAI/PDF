import React, { useState, useEffect } from 'react';
import { X, GraduationCap, RefreshCw, CheckCircle2, HelpCircle, ChevronRight, ChevronLeft, Award } from 'lucide-react';
import { QuizQuestion } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  
  quizQuestions: QuizQuestion[];
  quizLoading: boolean;
  quizSubmitted: boolean;
  currentAnswers: Record<number, number>;
  onAnswer: (qId: number, optionIdx: number) => void;
  onSubmitQuiz: () => void;
  onResetQuiz: () => void;
  startQuiz: () => void;
  quizReady: boolean;
  quizRange: {start: number, end: number} | null;
}

const QuizPanel: React.FC<Props> = ({ 
  isOpen, onClose,
  quizQuestions, quizLoading, quizSubmitted, currentAnswers, onAnswer, onSubmitQuiz, onResetQuiz, startQuiz, quizReady, quizRange
}) => {
  
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  // Reset index when quiz opens or new questions generated
  useEffect(() => {
    if (isOpen && quizReady && !quizSubmitted) {
      setActiveQuestionIndex(0);
    }
  }, [isOpen, quizReady, quizSubmitted]);

  if (!isOpen) return null;

  const totalQuestions = quizQuestions.length;
  const currentQ = quizQuestions[activeQuestionIndex];
  const progress = totalQuestions > 0 ? ((activeQuestionIndex + 1) / totalQuestions) * 100 : 0;
  
  const handleNext = () => {
    if (activeQuestionIndex < totalQuestions - 1) {
      setActiveQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (activeQuestionIndex > 0) {
      setActiveQuestionIndex(prev => prev - 1);
    }
  };

  // Calculate score
  const correctCount = quizQuestions.filter((q) => currentAnswers[q.id] === q.correctAnswer).length;

  return (
    <>
      {/* Removed Backdrop to allow reading text behind */}
      {/* <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[90]" onClick={onClose} /> */}
      
      {/* Slide-in Panel - Width reduced from 480px to 400px (w-[400px]) to reduce blockage */}
      <div className="fixed top-16 right-0 h-[calc(100vh-4rem)] w-[400px] bg-white shadow-2xl z-[100] transform transition-transform duration-300 ease-in-out flex flex-col font-sans border-l border-gray-100 animate-in slide-in-from-right">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 bg-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                 <GraduationCap size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Comprehension</h2>
                {quizRange && (
                   <p className="text-xs text-indigo-600 font-medium">Pages {quizRange.start} - {quizRange.end}</p>
                )}
                {quizSubmitted ? (
                   <p className="text-xs text-emerald-600 font-bold">Review Mode</p>
                ) : !quizRange ? (
                   <p className="text-xs text-gray-500">New Session</p>
                ) : (
                    <p className="text-xs text-gray-500">Question {activeQuestionIndex + 1} of {totalQuestions || 3}</p>
                )}
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Progress Bar (Only when quiz is active/ready) */}
          {quizReady && (
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
               <div 
                 className={`h-full transition-all duration-300 ${quizSubmitted ? 'bg-emerald-500' : 'bg-indigo-600'}`} 
                 style={{ width: quizSubmitted ? '100%' : `${progress}%` }} 
               />
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scroll bg-gray-50/50 p-6 flex flex-col">
            
            {/* STATE: Start Screen */}
            {!quizReady && !quizLoading && (
               <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
                 <div className="w-24 h-24 bg-white rounded-full shadow-sm flex items-center justify-center text-indigo-200 mb-2">
                   <HelpCircle size={48} strokeWidth={1.5} />
                 </div>
                 <div>
                   <h3 className="text-xl font-bold text-gray-900">Ready to start?</h3>
                   <p className="text-gray-500 mt-2 max-w-xs mx-auto leading-relaxed">AI will generate questions based on your recent reading progress.</p>
                 </div>
                 <button 
                    onClick={startQuiz}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-4 px-10 rounded-xl shadow-xl shadow-indigo-200 transition-all active:scale-95 w-full max-w-xs text-base"
                 >
                   Generate Quiz
                 </button>
               </div>
            )}

            {/* STATE: Loading */}
            {quizLoading && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <GraduationCap size={20} className="text-indigo-600" />
                    </div>
                </div>
                <div className="text-center">
                    <p className="text-gray-900 font-medium">Analyzing text...</p>
                    <p className="text-gray-400 text-sm mt-1">Creating your personalized quiz</p>
                </div>
              </div>
            )}

            {/* STATE: Active Question (Single View) */}
            {quizReady && !quizLoading && currentQ && (
              <div className="flex-1 flex flex-col justify-center animate-in fade-in slide-in-from-right-4 duration-300 key={activeQuestionIndex}">
                
                {/* Score Banner (Review Mode) */}
                {quizSubmitted && activeQuestionIndex === 0 && (
                   <div className="mb-6 bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center font-bold text-lg">
                        {Math.round((correctCount / totalQuestions) * 100)}%
                      </div>
                      <div>
                        <h4 className="font-bold text-emerald-900">Quiz Completed!</h4>
                        <p className="text-xs text-emerald-700">You got {correctCount} out of {totalQuestions} correct.</p>
                      </div>
                   </div>
                )}

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6 relative overflow-hidden">
                   <span className="absolute top-0 right-0 px-4 py-2 bg-gray-50 text-xs font-bold text-gray-300 rounded-bl-xl border-b border-l border-gray-100">
                     Q{activeQuestionIndex + 1}
                   </span>
                   <p className="font-bold text-gray-900 text-xl leading-relaxed mt-2 mb-6">
                     {currentQ.question}
                   </p>

                   <div className="space-y-3">
                      {currentQ.options.map((opt, oIdx) => {
                        const isSelected = currentAnswers[currentQ.id] === oIdx;
                        const isCorrect = currentQ.correctAnswer === oIdx;
                        
                        let btnClass = "w-full text-left p-4 rounded-xl text-base transition-all border-2 relative ";
                        
                        if (quizSubmitted) {
                          if (isCorrect) btnClass += "bg-emerald-50 border-emerald-500 text-emerald-900 font-medium";
                          else if (isSelected) btnClass += "bg-rose-50 border-rose-500 text-rose-900 opacity-70";
                          else btnClass += "bg-white border-transparent text-gray-400 opacity-50 grayscale";
                        } else {
                           btnClass += isSelected 
                            ? "bg-indigo-50 border-indigo-600 text-indigo-900 font-medium shadow-sm" 
                            : "bg-gray-50 border-transparent text-gray-600 hover:bg-gray-100 hover:border-gray-200";
                        }

                        return (
                          <button 
                            key={oIdx}
                            disabled={quizSubmitted}
                            onClick={() => onAnswer(currentQ.id, oIdx)}
                            className={btnClass}
                          >
                            <span className="mr-3 font-mono opacity-50 text-sm">{String.fromCharCode(65 + oIdx)}.</span>
                            {opt}
                            {quizSubmitted && isCorrect && (
                                <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-600" size={20} />
                            )}
                          </button>
                        );
                      })}
                   </div>
                </div>

                {/* Explanation (Review Mode) */}
                {quizSubmitted && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5 animate-in fade-in slide-in-from-bottom-2">
                        <div className="flex items-center gap-2 mb-2 text-indigo-900 font-bold text-sm">
                            <Award size={16} />
                            Explanation
                        </div>
                        <p className="text-indigo-800 text-sm leading-relaxed">
                            {currentQ.explanation}
                        </p>
                    </div>
                )}
              </div>
            )}
        </div>

        {/* Footer Actions */}
        {quizReady && !quizLoading && (
            <div className="p-6 border-t border-gray-100 bg-white flex items-center justify-between gap-4">
                
                {/* Previous Button */}
                <button 
                  onClick={handlePrev}
                  disabled={activeQuestionIndex === 0}
                  className="flex items-center justify-center w-12 h-12 rounded-full hover:bg-gray-100 text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronLeft size={24} />
                </button>

                {/* Action Button (Next or Submit or Reset) */}
                <div className="flex-1">
                   {/* If Review Mode is active and we are at the end */}
                   {quizSubmitted && activeQuestionIndex === totalQuestions - 1 ? (
                      <button 
                         onClick={() => {
                             setActiveQuestionIndex(0);
                             onResetQuiz();
                         }}
                         className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg"
                      >
                         <RefreshCw size={18} /> New Quiz
                      </button>
                   ) : (
                      /* Next or Submit */
                      activeQuestionIndex < totalQuestions - 1 ? (
                        <button 
                           onClick={handleNext}
                           className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
                        >
                           Next Question
                        </button>
                      ) : (
                        /* Only show Submit if not submitted yet. If submitted, this button simply won't appear due to logic above or we change it to 'Finish Review' */
                        !quizSubmitted ? (
                            <button 
                                onClick={onSubmitQuiz}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-200 active:scale-95 transition-all"
                            >
                                Submit Answers
                            </button>
                        ) : (
                            // Fallback for "Next" in review mode when not at end
                            <button 
                                onClick={handleNext}
                                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3.5 rounded-xl transition-colors"
                            >
                                Next
                            </button>
                        )
                      )
                   )}
                </div>

                {/* Spacer for alignment if needed, or just keep centered logic */}
            </div>
        )}
      </div>
    </>
  );
};

export default QuizPanel;