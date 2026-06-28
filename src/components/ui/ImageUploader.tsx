import { useState, useCallback } from 'react'
import { Upload, X, ImageIcon, Loader2 } from 'lucide-react'
import { uploadImage, validateImageFile, getOptimizedUrl } from '@/lib/cloudinary/uploadService'
import { cn } from '@/utils'

interface ImageUploaderProps {
  value?: string
  onChange: (url: string | undefined) => void
  className?: string
}

export const ImageUploader = ({ value, onChange, className }: ImageUploaderProps) => {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string>()

  const handleFile = useCallback(async (file: File) => {
    setError(undefined)
    const validation = validateImageFile(file)
    if (!validation.valid) {
      setError(validation.error)
      return
    }

    setUploading(true)
    setProgress(0)
    try {
      const result = await uploadImage(file, (p) => setProgress(p))
      onChange(result.url)
    } catch {
      setError('Upload thất bại. Vui lòng thử lại.')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }, [onChange])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  if (value) {
    return (
      <div className={cn('relative group rounded-xl overflow-hidden border border-zinc-800', className)}>
        <img
          src={getOptimizedUrl(value, { width: 600, height: 300 })}
          alt="Product"
          className="w-full h-40 object-cover"
        />
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className={cn(
            'absolute top-2 right-2 p-1.5 rounded-lg',
            'bg-zinc-900/80 text-zinc-400 hover:text-red-400',
            'opacity-0 group-hover:opacity-100 transition-opacity'
          )}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return (
    <div className={className}>
      <label
        className={cn(
          'flex flex-col items-center justify-center gap-3',
          'h-40 rounded-xl border-2 border-dashed cursor-pointer',
          'transition-colors',
          dragOver
            ? 'border-indigo-500 bg-indigo-500/5'
            : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50',
          uploading && 'pointer-events-none'
        )}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <input type="file" accept="image/*" className="hidden" onChange={handleInput} />

        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
            <div className="w-32 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-zinc-500">{progress}%</p>
          </div>
        ) : (
          <>
            <div className="p-3 rounded-xl bg-zinc-800/60">
              <ImageIcon className="w-6 h-6 text-zinc-500" />
            </div>
            <div className="text-center">
              <p className="text-sm text-zinc-400">
                <span className="text-indigo-400">Chọn ảnh</span> hoặc kéo thả vào đây
              </p>
              <p className="text-xs text-zinc-600 mt-1">JPG, PNG, WebP tối đa 5MB</p>
            </div>
            <Upload className="w-4 h-4 text-zinc-600" />
          </>
        )}
      </label>
      {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
    </div>
  )
}
