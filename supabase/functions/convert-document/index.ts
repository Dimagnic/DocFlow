// DocFlow — Edge Function: convert-document
// Ing. Nicolás Gontaro
//
// Flujo:
// 1. Recibe jobId + pdfUrl + language
// 2. Descarga el PDF
// 3. Extrae el texto con pdf-parse
// 4. Envía a Claude API para corregir + traducir
// 5. Genera Word (.docx) con el texto corregido
// 6. Convierte Word a PDF con LibreOffice
// 7. Sube ambos a Supabase Storage
// 8. Actualiza el registro en BD

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL        = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANTHROPIC_API_KEY   = Deno.env.get('ANTHROPIC_API_KEY')!

const LANGUAGE_NAMES: Record<string, string> = {
  es:  'español',
  ar:  'árabe',
  id:  'indonesio',
  de:  'alemán',
  zh:  'chino mandarín',
  tr:  'turco',
  fil: 'filipino (tagalog)',
  hi:  'hindi',
}

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

  try {
    const { jobId, pdfUrl, language } = await req.json()
    if (!jobId || !pdfUrl || !language) throw new Error('Faltan parámetros requeridos')

    const langName = LANGUAGE_NAMES[language] ?? 'español'

    // ── 1. Descargar PDF ──────────────────────────────────────
    const pdfResp = await fetch(pdfUrl)
    if (!pdfResp.ok) throw new Error('No se pudo descargar el PDF')
    const pdfBuffer = await pdfResp.arrayBuffer()

    // ── 2. Extraer texto con pdf-parse ────────────────────────
    const pdfParse = (await import('https://esm.sh/pdf-parse@1.1.1')).default
    const pdfData  = await pdfParse(Buffer.from(pdfBuffer))
    const rawText  = pdfData.text?.trim()
    if (!rawText || rawText.length < 10) throw new Error('No se pudo extraer texto del PDF. Asegúrate de que no sea un PDF escaneado.')

    // ── 3. Corregir + traducir con Claude ─────────────────────
    const claudeResp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key':         ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type':      'application/json',
      },
      body: JSON.stringify({
        model:      'claude-sonnet-4-20250514',
        max_tokens: 8000,
        messages: [{
          role: 'user',
          content: `Eres un editor profesional de documentos. Tu tarea es:

1. Corregir todos los errores ortográficos, gramaticales y de puntuación del siguiente texto.
2. Mejorar la redacción donde sea necesario, manteniendo el significado original.
3. Traducir el resultado al idioma: ${langName}.
4. Devolver ÚNICAMENTE el texto corregido y traducido, sin explicaciones, sin comentarios, sin formato markdown. Solo el texto limpio.

TEXTO ORIGINAL:
${rawText}`,
        }],
      }),
    })

    if (!claudeResp.ok) {
      const err = await claudeResp.json()
      throw new Error('Error en Claude API: ' + (err.error?.message ?? claudeResp.statusText))
    }

    const claudeData  = await claudeResp.json()
    const corrected   = claudeData.content?.[0]?.text?.trim()
    if (!corrected) throw new Error('Claude no devolvió texto corregido')

    // ── 4. Generar Word (.docx) ───────────────────────────────
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = await import('https://esm.sh/docx@8')

    const paragraphs = corrected.split('\n').filter(l => l.trim()).map((line, i) => {
      const isTitle = i === 0 && line.length < 80
      return new Paragraph({
        children: [new TextRun({
          text:  line,
          size:  isTitle ? 32 : 24,
          bold:  isTitle,
          color: isTitle ? '1a2557' : '333333',
          font:  'Calibri',
        })],
        heading:   isTitle ? HeadingLevel.HEADING_1 : undefined,
        alignment: AlignmentType.JUSTIFIED,
        spacing:   { after: isTitle ? 240 : 120, line: 276 },
      })
    })

    // Footer
    paragraphs.push(
      new Paragraph({ children: [new TextRun({ text: '', size: 24 })], spacing: { before: 480 } }),
      new Paragraph({
        children: [new TextRun({
          text:    `Documento procesado por DocFlow — Ing. Nicolás Gontaro — Idioma: ${langName}`,
          size:    18,
          color:   'aaaaaa',
          italics: true,
        })],
        alignment: AlignmentType.CENTER,
      })
    )

    const wordDoc  = new Document({ sections: [{ properties: {}, children: paragraphs }] })
    const wordBuff = await Packer.toBuffer(wordDoc)

    // ── 5. Subir Word a Storage ───────────────────────────────
    const wordPath = `outputs/${jobId}.docx`
    const { error: wordUpErr } = await supabase.storage
      .from('docflow-files')
      .upload(wordPath, wordBuff, { contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', upsert: true })

    if (wordUpErr) throw new Error('Error subiendo Word: ' + wordUpErr.message)
    const { data: { publicUrl: wordUrl } } = supabase.storage.from('docflow-files').getPublicUrl(wordPath)

    // ── 6. Generar PDF de salida con ReportLab-like approach ──
    // Generamos un PDF directamente desde el texto corregido
    // usando jsPDF en Deno (edge-compatible)
    const { jsPDF } = await import('https://esm.sh/jspdf@2')
    const pdfDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' })

    const margin = 25
    const pageW  = pdfDoc.internal.pageSize.getWidth()
    const pageH  = pdfDoc.internal.pageSize.getHeight()
    const maxW   = pageW - margin * 2
    let   y      = margin

    const lines = corrected.split('\n').filter(l => l.trim())

    lines.forEach((line, i) => {
      const isTitle = i === 0 && line.length < 80

      if (isTitle) {
        pdfDoc.setFont('times', 'bold')
        pdfDoc.setFontSize(18)
        pdfDoc.setTextColor(26, 37, 87)
        const wrapped = pdfDoc.splitTextToSize(line, maxW)
        if (y + wrapped.length * 9 > pageH - margin) { pdfDoc.addPage(); y = margin }
        pdfDoc.text(wrapped, pageW / 2, y, { align: 'center' })
        y += wrapped.length * 9 + 8
      } else {
        pdfDoc.setFont('times', 'normal')
        pdfDoc.setFontSize(11)
        pdfDoc.setTextColor(80, 80, 80)
        const wrapped = pdfDoc.splitTextToSize(line, maxW)
        if (y + wrapped.length * 6 > pageH - margin) { pdfDoc.addPage(); y = margin }
        pdfDoc.text(wrapped, margin, y)
        y += wrapped.length * 6 + 4
      }
    })

    // Footer en cada página
    const totalPages = pdfDoc.internal.getNumberOfPages()
    for (let p = 1; p <= totalPages; p++) {
      pdfDoc.setPage(p)
      pdfDoc.setFont('times', 'italic')
      pdfDoc.setFontSize(8)
      pdfDoc.setTextColor(180, 180, 180)
      pdfDoc.text(
        `DocFlow · Ing. Nicolás Gontaro · Idioma: ${langName} · Página ${p} de ${totalPages}`,
        pageW / 2, pageH - 10, { align: 'center' }
      )
    }

    const pdfOutput = pdfDoc.output('arraybuffer')
    const pdfPath   = `outputs/${jobId}-corrected.pdf`

    const { error: pdfUpErr } = await supabase.storage
      .from('docflow-files')
      .upload(pdfPath, pdfOutput, { contentType: 'application/pdf', upsert: true })

    if (pdfUpErr) throw new Error('Error subiendo PDF: ' + pdfUpErr.message)
    const { data: { publicUrl: outputPdfUrl } } = supabase.storage.from('docflow-files').getPublicUrl(pdfPath)

    // ── 7. Actualizar BD ──────────────────────────────────────
    await supabase.from('conversion_jobs').update({
      status:          'done',
      word_url:        wordUrl,
      output_pdf_url:  outputPdfUrl,
    }).eq('id', jobId)

    return new Response(
      JSON.stringify({ success: true, wordUrl, pdfUrl: outputPdfUrl }),
      { headers: { ...CORS, 'Content-Type': 'application/json' } }
    )

  } catch (err) {
    console.error('DocFlow Edge Function error:', err)

    // Intentar actualizar el job como error
    try {
      const { jobId } = await req.clone().json().catch(() => ({}))
      if (jobId) {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
        await supabase.from('conversion_jobs').update({
          status: 'error',
          error_message: err.message,
        }).eq('id', jobId)
      }
    } catch {}

    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } }
    )
  }
})
