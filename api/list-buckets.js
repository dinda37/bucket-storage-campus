import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
  const { data, error } = await supabase.storage.listBuckets()

  if (error) return res.status(500).json({ error: error.message })

  const names = data.map((b) => b.name).filter((name) => name.startsWith('bucket-'))
  return res.status(200).json({ buckets: names })
}