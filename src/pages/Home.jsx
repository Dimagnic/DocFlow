import { FileText, Zap, Globe, Shield } from 'lucide-react'
import { useConverter } from '@/hooks/useConverter'
import DropZone from '@/components/DropZone'
import LanguageSelector from '@/components/LanguageSelector'
import ProcessingStatus from '@/components/ProcessingStatus'
import DownloadPanel from '@/components/DownloadPanel'

const FEATURES = [
  { icon:Zap,     title:'Corrección con IA',    desc:'Errores gramaticales y ortográficos corregidos automáticamente' },
  { icon:Globe,   title:'8 idiomas',             desc:'Español, árabe, indonesio, alemán, chino, turco, filipino e hindi' },
  { icon:FileText,title:'Word + PDF',            desc:'Recibes ambos formatos listos para usar y compartir' },
  { icon:Shield,  title:'Seguro y privado',      desc:'Tus archivos se eliminan automáticamente después de 24 horas' },
]

export default function Home() {
  const { file, setFile, language, setLanguage, step, result, error, reset, startConversion } = useConverter()
  const processing = step && step !== 'done'

  return (
    <div className="min-h-screen bg-gray-50">

      {/* NAV */}
      <nav className="bg-brand-dark border-b-2 border-accent sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <FileText size={16} className="text-white"/>
            </div>
            <div>
              <span className="font-display text-white text-lg leading-none">DocFlow</span>
              <span className="hidden sm:block text-[9px] text-gold uppercase tracking-widest ml-2">Conversor de Documentos IA</span>
            </div>
          </div>
          <span className="text-xs text-white/40 font-light">Desarrollado por Ing. Nicolás Gontaro</span>
        </div>
      </nav>

      {/* HERO */}
      <section className="bg-brand py-20 px-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 rounded-full border border-gold/10 pointer-events-none"/>
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/25 px-4 py-1.5 rounded-full mb-6">
            <Zap size={12} className="text-gold"/>
            <span className="text-[11px] text-gold uppercase tracking-widest font-semibold">Inteligencia Artificial</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl text-white leading-tight mb-5">
            Convierte y corrige<br/>
            <em className="text-gold not-italic">documentos PDF</em> con IA
          </h1>
          <p className="text-white/65 text-lg font-light leading-relaxed max-w-2xl mx-auto">
            Sube tu PDF, elige el idioma y recibe el documento corregido
            en formato Word y PDF en segundos.
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-white border-b border-gray-100 py-10 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {FEATURES.map(f => (
            <div key={f.title} className="text-center">
              <div className="w-10 h-10 bg-brand/8 rounded-xl flex items-center justify-center mx-auto mb-3">
                <f.icon size={18} className="text-brand"/>
              </div>
              <p className="text-xs font-semibold text-brand mb-1">{f.title}</p>
              <p className="text-xs text-gray-400 font-light leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MAIN CONVERTER */}
      <section className="py-16 px-6">
        <div className="max-w-2xl mx-auto space-y-6">

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* Resultado */}
          {result
            ? <DownloadPanel result={result} onReset={reset}/>
            : (
              <>
                {/* Drop zone */}
                <div className="card">
                  <p className="label mb-4">Paso 1 — Selecciona tu PDF</p>
                  <DropZone file={file} onFile={setFile} disabled={processing}/>
                </div>

                {/* Language */}
                <div className="card">
                  <p className="label mb-1">Paso 2 — Elige el idioma de salida</p>
                  <p className="text-xs text-gray-400 mb-4 font-light">El documento será corregido y entregado en el idioma seleccionado</p>
                  <LanguageSelector value={language} onChange={setLanguage} disabled={processing}/>
                </div>

                {/* Processing */}
                {processing && <ProcessingStatus step={step}/>}

                {/* CTA */}
                {!processing && (
                  <button
                    onClick={startConversion}
                    disabled={!file}
                    className="btn-primary w-full justify-center py-4 text-base"
                  >
                    <Zap size={18}/>
                    Convertir y corregir con IA
                  </button>
                )}
              </>
            )
          }

          <p className="text-center text-xs text-gray-300 font-light">
            Los archivos se eliminan automáticamente después de 24 horas.
            Máximo 20 MB por archivo.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-brand-dark border-t-2 border-accent py-8 px-6 mt-8">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
              <FileText size={13} className="text-white"/>
            </div>
            <span className="font-display text-white text-base">DocFlow</span>
          </div>
          <p className="text-white/30 text-xs font-light">
            &copy; {new Date().getFullYear()} DocFlow &middot; Desarrollado por el Ing. Nicolás Gontaro
          </p>
        </div>
      </footer>
    </div>
  )
}