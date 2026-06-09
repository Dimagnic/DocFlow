import { LANGUAGES } from '@/hooks/useConverter'

export default function LanguageSelector({ value, onChange, disabled }) {
  return (
    <div>
      <p className="label mb-3">Idioma de salida</p>
      <div className="grid grid-cols-4 gap-2">
        {LANGUAGES.map(lang => (
          <button
            key={lang.code}
            onClick={() => onChange(lang.code)}
            disabled={disabled}
            className={
              'flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-xs font-medium transition ' +
              (value === lang.code
                ? 'border-accent bg-accent/5 text-accent'
                : 'border-gray-200 text-gray-500 hover:border-brand/30 hover:text-brand') +
              (disabled ? ' opacity-50 cursor-not-allowed' : '')
            }
          >
            <span className="text-2xl">{lang.flag}</span>
            <span>{lang.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}