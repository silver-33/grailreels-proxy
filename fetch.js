// api/fetch.js — Vercel Serverless Proxy
// Receives { url } in POST body, calls RapidAPI, returns reel data.

export default async function handler(req, res) {
  // Allow browser requests from anywhere
  res.setHeader("Access-Control-Allow-Origin", "*")
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS")
  res.setHeader("Access-Control-Allow-Headers", "Content-Type")

  if (req.method === "OPTIONS") return res.status(200).end()
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })

  const { url } = req.body || {}
  if (!url) return res.status(400).json({ error: "No URL provided" })

  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) return res.status(500).json({ error: "API key not configured on server" })

  try {
    const endpoint = `https://instagram-downloader-download-instagram-videos-stories1.p.rapidapi.com/index?url=${encodeURIComponent(url)}`

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "instagram-downloader-download-instagram-videos-stories1.p.rapidapi.com",
      },
    })

    const text = await response.text()

    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        return res.status(401).json({ error: "AUTH_ERROR" })
      if (response.status === 429)
        return res.status(429).json({ error: "RATE_LIMIT" })
      return res.status(response.status).json({ error: `HTTP_${response.status}` })
    }

    let data
    try { data = JSON.parse(text) } catch {
      return res.status(500).json({ error: "PARSE_ERROR" })
    }

    const videoUrl = data?.media || data?.video || data?.url || null
    const thumbnailUrl = data?.thumbnail || data?.image || null
    const caption = data?.title || data?.caption || ""
    const author = data?.author || data?.username || ""

    if (!videoUrl) return res.status(422).json({ error: "NO_VIDEO" })

    return res.status(200).json({ videoUrl, thumbnailUrl, caption, author })
  } catch (e) {
    return res.status(500).json({ error: "FETCH_FAILED", detail: e.message })
  }
}
