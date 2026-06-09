import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

export const LANGUAGES = [
  { code:'es',  name:'Español',    flag:'🇲🇽' },
  { code:'ar',  name:'Árabe',      flag:'🇸🇦' },
  { code:'id',  name:'Indonesio',  flag:'🇮🇩' },
  { code:'de',  name:'Alemán',     flag:'🇩🇪' },
  { code:'zh',  name:'Chino',      flag:'🇨🇳' },
  { code:'tr',  name:'Turco',      flag:'🇹🇷' },
  { code:'fil', name:'Filipino',   flag:'🇵🇭' },
  { code:'hi',  name:'Hindi',      flag:'🇮🇳' },
]

export const STEPS = [
  { id:'upload',   label:'Subiendo PDF...' },
  { id:'extract',  label:'Extrayendo texto...' },
  { id:'correct',  label:'Corrigiendo con IA...' },
  { id:'word',     label:'Generando Word...' },
  { id:'pdf',      label:'Generando PDF...' },
  { id:'done',     label:'Listo para descargar' },
]

export function useConverter() {
  const [file,       setFile]       = useState(null)
  const [language,   setLanguage]   = useState('es')
  const [step,       setStep]       = useState(null)  // null = idle
  const [result,     setResult]     = useState(null)  // { wordUrl, pdfUrl }
  const [error,      setError]      = useState(null)
  const [jobId,      setJobId]      = useState(null)

  function reset() {
    setFile(null); setStep(null); setResult(null); setError(null); setJobId(null)
  }

  async function startConversion() {
    if (!file) return toast.error('Selecciona un archivo PDF primero')
    setError(null)
    setResult(null)

    try {
      // 1. Subir PDF a Supabase Storage
      setStep('upload')
      const ext      = file.name.split('.').pop()
      const fileName = Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext
      const path     = 'uploads/' + fileName

      const { error: upErr } = await supabase.storage
        .from('docflow-files')
        .upload(path, file, { contentType: 'application/pdf' })

      if (upErr) throw new Error('Error subiendo el archivo: ' + upErr.message)

      const { data: { publicUrl } } = supabase.storage
        .from('docflow-files')
        .getPublicUrl(path)

      // 2. Crear registro en BD
      const { data: job, error: dbErr } = await supabase
        .from('conversion_jobs')
        .insert({
          original_name: file.name,
          pdf_url:       publicUrl,
          language,
          status:        'processing',
        })
        .select()
        .single()

      if (dbErr) throw new Error('Error creando trabajo: ' + dbErr.message)
      setJobId(job.id)

      // 3. Llamar Edge Function
      setStep('extract')
      const { data: fnData, error: fnErr } = await supabase.functions.invoke('convert-document', {
        body: { jobId: job.id, pdfUrl: publicUrl, language },
      })

      if (fnErr) throw new Error('Error en conversión: ' + fnErr.message)
      if (fnData?.error) throw new Error(fnData.error)

      setStep('done')
      setResult({ wordUrl: fnData.wordUrl, pdfUrl: fnData.pdfUrl, jobId: job.id })
      toast.success('Documento procesado exitosamente')

    } catch (err) {
      setError(err.message)
      setStep(null)
      toast.error(err.message)
    }
  }

  return { file, setFile, language, setLanguage, step, result, error, reset, startConversion }
}