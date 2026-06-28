// Cloudinary Free Plan — Direct Upload (unsigned preset)
// Setup: Cloudinary Console > Settings > Upload > Upload presets > Add unsigned preset

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string

export interface UploadResult {
  url: string
  publicId: string
  width: number
  height: number
}

// ============================================================
// UPLOAD IMAGE TO CLOUDINARY
// Direct browser-to-Cloudinary upload — no backend needed
// ============================================================

export const uploadImage = async (
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', 'pod-video-manager')

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        const data = JSON.parse(xhr.responseText)
        resolve({
          url: data.secure_url,
          publicId: data.public_id,
          width: data.width,
          height: data.height,
        })
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText}`))
      }
    }

    xhr.onerror = () => reject(new Error('Upload network error'))

    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`)
    xhr.send(formData)
  })
}

// ============================================================
// DELETE IMAGE FROM CLOUDINARY
// Note: Unsigned deletes require enabling "Enable unsigned deletion" in Cloudinary
// For production: use a Cloud Function with signed deletion
// ============================================================

export const deleteImage = async (publicId: string): Promise<void> => {
  // In production, call your backend/Cloud Function to delete with API secret
  // For now, log the public_id for manual cleanup or scheduled batch deletion
  console.warn('Image pending deletion:', publicId)
}

// ============================================================
// TRANSFORM URL — Generate optimized thumbnails
// ============================================================

export const getOptimizedUrl = (
  url: string,
  options: { width?: number; height?: number; quality?: number } = {}
): string => {
  const { width = 400, height = 300, quality = 80 } = options
  // Cloudinary URL transformation — insert w_,h_,c_fill,q_ before /upload/
  return url.replace(
    '/upload/',
    `/upload/w_${width},h_${height},c_fill,q_${quality},f_auto/`
  )
}

// ============================================================
// VALIDATE FILE BEFORE UPLOAD
// ============================================================

export const validateImageFile = (
  file: File
): { valid: boolean; error?: string } => {
  const MAX_SIZE = 5 * 1024 * 1024 // 5MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, error: 'Chỉ chấp nhận JPG, PNG, WebP, GIF' }
  }
  if (file.size > MAX_SIZE) {
    return { valid: false, error: 'File không được vượt quá 5MB' }
  }
  return { valid: true }
}
