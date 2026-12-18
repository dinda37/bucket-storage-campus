import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SECRET_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Environment variable server belum diatur.' })
  }

  const supabase = createClient(supabaseUrl, serviceKey)
  const { data, error } = await supabase.storage.listBuckets()

  if (error) return res.status(500).json({ error: error.message })

  const names = data.map((b) => b.name).filter((name) => name.startsWith('bucket-'))
  res.setHeader('Cache-Control', 'no-store')
  return res.status(200).json({ buckets: names })
}