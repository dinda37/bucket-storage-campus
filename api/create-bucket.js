import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Environment variable server belum diatur.' })
  }

  const rawName = typeof req.body?.name === 'string' ? req.body.name : ''
  const slug = rawName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^bucket-/, '')

  if (!slug || slug.length > 40) {
    return res.status(400).json({ error: 'Nama bucket tidak valid (maksimal 40 karakter).' })
  }

  const bucketName = `bucket-${slug}`
  const supabase = createClient(supabaseUrl, serviceKey)
  const { error } = await supabase.storage.createBucket(bucketName, { public: false })

  if (error) {
    const exists = /already exists/i.test(error.message)
    return res.status(exists ? 409 : 400).json({
      error: exists ? 'Bucket dengan nama itu sudah ada.' : error.message,
    })
  }

  return res.status(200).json({ name: bucketName })
}