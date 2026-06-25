import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { type, drood_total, cycle } = req.body

  const token = process.env.WHATSAPP_API_TOKEN
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const groupId = process.env.WHATSAPP_GROUP_ID

  if (!token || !phoneNumberId || !groupId) {
    return res.status(200).json({ skipped: true, reason: 'WhatsApp not configured' })
  }

  let message = ''
  if (type === 'drood_complete') {
    message = `🎉 *Alhamdulillah!* 🎉\n\nOur group has completed *125,000 Drood* (Cycle ${cycle})!\n\n🌙 Total: ${Number(drood_total).toLocaleString()} Durood\n\nJazakAllah Khair to everyone who contributed. May Allah ﷻ accept our efforts. 🤲\n\n_The admin will reset the counter for the next cycle insha'Allah._`
  } else if (type === 'drood_reset') {
    message = `🔄 *Drood Counter Reset*\n\nThe Drood counter has been reset by the admin. A new cycle has begun!\n\nLet's continue with renewed intentions. 💫`
  } else if (type === 'ayta_reset') {
    message = `🔄 *Ayta-e-Karima Counter Reset*\n\nThe Ayta-e-Karima counter has been reset by the admin.\n\n_لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ_`
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: groupId,
          type: 'text',
          text: { body: message, preview_url: false },
        }),
      }
    )

    const data = await response.json()
    if (!response.ok) {
      console.error('WhatsApp API error:', data)
      return res.status(500).json({ error: data })
    }

    return res.status(200).json({ success: true, data })
  } catch (err: any) {
    console.error('WhatsApp send error:', err)
    return res.status(500).json({ error: err.message })
  }
}
