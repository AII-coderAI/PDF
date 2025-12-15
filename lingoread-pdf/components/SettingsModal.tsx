import React, { useState, useEffect } from 'react';
import { X, Key, Check, AlertCircle, Eye, EyeOff, Server, Cpu } from 'lucide-react';
import { 
  getApiKey, setApiKey,
  getTranslationModel, setTranslationModel,
  getQuizModel, setQuizModel,
  DEFAULT_TRANS_MODEL, DEFAULT_QUIZ_MODEL
} from '../utils/storage';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const MODELS = [
  { id: 'Qwen/Qwen2.5-7B-Instruct', name: 'Qwen 2.5 7B (Fast & Efficient)' },
  { id: 'Qwen/Qwen2.5-72B-Instruct', name: 'Qwen 2.5 72B (Balanced)' },
  { id: 'deepseek-ai/DeepSeek-R1', name: 'DeepSeek R1 (Reasoning)' },
  { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek V3.2 (Latest)' },
  { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct', name: 'Llama 3.1 70B' },
  { id: 'pro/google/gemma-2-9b-it', name: 'Gemma 2 9B' }
];

const SettingsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKeyState] = useState('');
  const [transModel, setTransModelState] = useState('');
  const [quizModel, setQuizModelState] = useState('');
  
  const [saved, setSaved] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKeyState(getApiKey());
      setTransModelState(getTranslationModel());
      setQuizModelState(getQuizModel());
      setSaved(false);
      setShowPass(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    setApiKey(apiKey.trim());
    setTranslationModel(transModel.trim() || DEFAULT_TRANS_MODEL);
    setQuizModel(quizModel.trim() || DEFAULT_QUIZ_MODEL);
    
    setSaved(true);
    setTimeout(() => {
        setSaved(false);
        onClose();
    }, 800);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[100]" onClick={onClose} />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl shadow-2xl z-[101] p-6 animate-in fade-in zoom-in duration-200">
        
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
             <div className="bg-gray-100 p-2 rounded-lg text-gray-700">
                <Server size={20} />
             </div>
             <h2 className="text-xl font-bold text-gray-900">Settings</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">
          
          {/* API Key Input */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">SiliconFlow API Key</label>
            <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Key size={16} />
                </div>
                <input 
                    type={showPass ? "text" : "password"} 
                    value={apiKey}
                    onChange={(e) => setApiKeyState(e.target.value)}
                    placeholder="sk-..."
                    className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm font-mono"
                />
                <button 
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors"
                  type="button"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {/* Translation Model */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Cpu size={14} className="text-indigo-500"/> Translation Model
                </label>
                <div className="relative">
                    <select 
                        value={transModel}
                        onChange={(e) => setTransModelState(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm appearance-none bg-white"
                    >
                        {MODELS.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Quiz Model */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Cpu size={14} className="text-emerald-500"/> Quiz Generation Model
                </label>
                <div className="relative">
                    <select 
                        value={quizModel}
                        onChange={(e) => setQuizModelState(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm appearance-none bg-white"
                    >
                        {MODELS.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>
                </div>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <p>
                Get your key at <a href="https://cloud.siliconflow.cn" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">SiliconFlow Cloud</a>. Keys are stored locally in your browser.
              </p>
          </div>

          <div className="pt-2">
            <button 
                onClick={handleSave}
                className={`w-full py-3.5 rounded-xl font-bold text-white transition-all flex items-center justify-center gap-2 ${saved ? 'bg-emerald-500' : 'bg-gray-900 hover:bg-black active:scale-95'}`}
            >
                {saved ? (
                    <>
                        <Check size={18} /> Saved
                    </>
                ) : (
                    "Save Changes"
                )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SettingsModal;