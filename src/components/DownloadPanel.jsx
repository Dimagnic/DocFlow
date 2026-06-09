import { FileText, FileDown, RotateCcw } from 'lucide-react'

export default function DownloadPanel({ result, onReset }) {
  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
          <span className="text-xl">✅</span>
        </div>
        <div>
          <p className="font-semibold text-brand text-sm">Conversión completada</p>
          <p className="text-gray-400 text-xs">Tus archivos están listos para descargar</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <a
          href={result.wordUrl}
          download
          target="_blank"
          rel="noopener"
          className="flex flex-col items-center gap-2 p-4 border-2 border-brand/20 rounded-xl hover:border-brand hover:bg-brand/5 transition group"
        >
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition">
            <FileText size={20} className="text-blue-600"/>
          </div>
          <span className="text-xs font-semibold text-brand">Descargar Word</span>
          <span className="text-[10px] text-gray-400">.docx</span>
        </a>

        <a
          href={result.pdfUrl}
          download
          target="_blank"
          rel="noopener"
          className="flex flex-col items-center gap-2 p-4 border-2 border-accent/20 rounded-xl hover:border-accent hover:bg-accent/5 transition group"
        >
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center group-hover:bg-red-200 transition">
            <FileDown size={20} className="text-red-600"/>
          </div>
          <span className="text-xs font-semibold text-brand">Descargar PDF</span>
          <span className="text-[10px] text-gray-400">.pdf</span>
        </a>
      </div>

      <button onClick={onReset} className="w-full flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-brand transition py-2">
        <RotateCcw size={14}/> Convertir otro documento
      </button>
    </div>
  )
}