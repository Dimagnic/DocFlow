import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { FileText, Upload, X } from 'lucide-react'

export default function DropZone({ file, onFile, disabled }) {
  const onDrop = useCallback(accepted => {
    if (accepted[0]) onFile(accepted[0])
  }, [onFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled,
  })

  if (file) return (
    <div className="flex items-center gap-4 bg-brand/5 border-2 border-brand/20 rounded-2xl p-5">
      <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
        <FileText size={24} className="text-accent"/>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-brand text-sm truncate">{file.name}</p>
        <p className="text-gray-400 text-xs mt-0.5">{(file.size/1024/1024).toFixed(2)} MB</p>
      </div>
      {!disabled && (
        <button onClick={()=>onFile(null)} className="text-gray-300 hover:text-red-500 transition p-1">
          <X size={18}/>
        </button>
      )}
    </div>
  )

  return (
    <div {...getRootProps()} className={
      'border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition ' +
      (isDragActive ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-brand/40 hover:bg-gray-50') +
      (disabled ? ' opacity-50 cursor-not-allowed' : '')
    }>
      <input {...getInputProps()}/>
      <div className="w-16 h-16 bg-brand/8 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Upload size={28} className="text-brand/50"/>
      </div>
      <p className="font-semibold text-brand mb-1">
        {isDragActive ? 'Suelta el PDF aquí' : 'Arrastra tu PDF aquí'}
      </p>
      <p className="text-gray-400 text-sm">o haz clic para seleccionar</p>
      <p className="text-gray-300 text-xs mt-3">Solo archivos PDF · Máximo 20 MB</p>
    </div>
  )
}