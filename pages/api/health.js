/**
 * Health check endpoint
 */

export default function handler(req, res) {
  if (req.method === 'GET') {
    res.status(200).json({
      status: 'ok',
      service: 'agora-new-microservice',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
