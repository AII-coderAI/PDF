import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, MessageSquarePlus } from 'lucide-react';

// WORKER SETUP
// Using unpkg for the worker source is generally more reliable for the worker script specifically.
// Must match the version of pdfjs-dist used in index.html (4.4.168)
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

interface Props {
  file: File | null;
  scale: number;
  pageNumber: number;
  setPageNumber: (n: number) => void;
  onTextSelection: (text: string, x: number, y: number) => void;
  onDocumentLoadSuccess: (pdf: PDFDocumentProxy) => void;
}

const PDFViewer: React.FC<Props> = ({
  file,
  scale,
  pageNumber,
  setPageNumber,
  onTextSelection,
  onDocumentLoadSuccess,
}) => {
  const [numPages, setNumPages] = useState<number>(0);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionButton, setSelectionButton] = useState<{ x: number, y: number, text: string } | null>(null);

  // Configuration options to ensure fonts and cmaps load correctly from CDN
  const options = useMemo(() => ({
    cMapUrl: 'https://unpkg.com/pdfjs-dist@4.4.168/cmaps/',
    cMapPacked: true, // Optimizes loading of CMaps for Chinese characters
    standardFontDataUrl: 'https://unpkg.com/pdfjs-dist@4.4.168/standard_fonts/',
  }), []);

  const handleDocumentLoadSuccess = (pdf: PDFDocumentProxy) => {
    setNumPages(pdf.numPages);
    onDocumentLoadSuccess(pdf);
  };

  const onDocumentLoadProgress = (data: { loaded: number; total: number }) => {
    if (data.total > 0) {
      setLoadProgress(Math.round((data.loaded / data.total) * 100));
    }
  };

  // Clear selection when page changes
  useEffect(() => {
    setSelectionButton(null);
  }, [pageNumber, scale]);

  // --- Text Selection Logic ---
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      
      // 1. If no selection or collapsed, hide button
      if (!selection || selection.isCollapsed) {
        setSelectionButton(null);
        return;
      }

      // 2. CRITICAL FIX: If selection is NOT inside the PDF container (e.g., inside Sidebar), hide the button.
      // This prevents the PDF translation button from persisting when users select text in the sidebar.
      if (containerRef.current && selection.anchorNode && !containerRef.current.contains(selection.anchorNode)) {
        setSelectionButton(null);
      }
    };

    const handleMouseUp = (event: MouseEvent) => {
      // Ignore if clicking on the Translate button itself or any other button
      if ((event.target as HTMLElement).closest('button')) {
        return;
      }

      // Small timeout to ensure selection is finalized by browser
      setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
          setSelectionButton(null);
          return;
        }

        const text = selection.toString().trim();
        if (!text) {
          setSelectionButton(null);
          return;
        }

        // Ensure selection is inside our PDF container
        if (containerRef.current && !containerRef.current.contains(selection.anchorNode)) {
          return;
        }

        // Calculate position based on the selection range, not just mouse cursor
        // This ensures the button appears near the text even if selected via keyboard or drag
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        // If rect is empty (e.g. invisible text), fallback to mouse event
        const x = rect.width > 0 ? rect.left + (rect.width / 2) : event.clientX;
        const y = rect.height > 0 ? rect.top : event.clientY;

        setSelectionButton({
          x: x,
          y: y - 10, // Slightly above the text
          text: text
        });
      }, 10);
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('selectionchange', handleSelectionChange);
    
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, []);

  const handleTranslateClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Stop bubbling
    
    if (selectionButton) {
      // 1. Clear selection immediately to remove visual highlight and prevent interference
      window.getSelection()?.removeAllRanges();
      
      // 2. Hide button explicitly
      setSelectionButton(null);
      
      // 3. Trigger translation
      onTextSelection(selectionButton.text, selectionButton.x, selectionButton.y);
    }
  };

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        No PDF Loaded
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full overflow-auto bg-[#f3f4f6] flex flex-col items-center py-8 custom-scroll"
    >
      <Document
        file={file}
        onLoadSuccess={handleDocumentLoadSuccess}
        onLoadProgress={onDocumentLoadProgress}
        options={options}
        className="shadow-2xl"
        loading={
          <div className="text-gray-500 mt-20 flex flex-col items-center gap-3">
            <div className="animate-spin h-6 w-6 border-2 border-indigo-500 rounded-full border-t-transparent"></div>
            <span className="font-medium">Loading PDF... {loadProgress > 0 ? `${loadProgress}%` : ''}</span>
          </div>
        }
        error={
            <div className="text-red-500 mt-20 bg-red-50 p-6 rounded-lg border border-red-100 flex flex-col items-center gap-2">
                <span className="font-bold">Failed to load PDF</span>
                <span className="text-sm">Please try another file or refresh.</span>
            </div>
        }
      >
        <Page 
          key={`page_${pageNumber}_${scale}`} // Force re-render on scale change to realign text layer
          pageNumber={pageNumber} 
          scale={scale} 
          renderTextLayer={true}
          renderAnnotationLayer={false}
          className="bg-white"
          loading={<div className="h-[800px] w-[600px] bg-white animate-pulse rounded shadow" />}
        />
      </Document>

      {selectionButton && (
        <button
          onClick={handleTranslateClick}
          onMouseDown={(e) => e.stopPropagation()} // Prevent selection clear on mouse down
          style={{ 
            position: 'fixed', 
            left: selectionButton.x, 
            top: selectionButton.y 
          }}
          className="z-[100] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1.5 px-4 rounded-full shadow-xl flex items-center gap-2 animate-in fade-in zoom-in duration-200 transform -translate-x-1/2 -translate-y-full"
        >
          <MessageSquarePlus size={16} />
          Translate
        </button>
      )}

      {numPages > 0 && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-md border border-gray-200 shadow-xl rounded-full px-6 py-3 flex items-center gap-6 z-[60] transition-all hover:scale-105">
          <button 
            disabled={pageNumber <= 1}
            onClick={() => setPageNumber(Math.max(1, pageNumber - 1))}
            className="p-2 hover:bg-gray-100 rounded-full disabled:opacity-30 text-gray-700 transition-colors"
          >
            <ChevronLeft size={24} />
          </button>
          <span className="font-mono text-lg font-bold text-gray-800">
            {pageNumber} <span className="text-gray-400 font-normal mx-1">/</span> {numPages}
          </span>
          <button 
            disabled={pageNumber >= numPages}
            onClick={() => setPageNumber(Math.min(numPages, pageNumber + 1))}
            className="p-2 hover:bg-gray-100 rounded-full disabled:opacity-30 text-gray-700 transition-colors"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}
    </div>
  );
};

export default PDFViewer;