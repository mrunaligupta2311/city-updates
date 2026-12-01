const APK_URL =
  'https://expo.dev/artifacts/eas/LOFNnbhrCNIOfhWB96khiANZf6JZnjPogvx2JwTau5w.apk';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const response = await fetch(APK_URL);

    if (!response.ok) {
      return res.status(502).send('APK download is temporarily unavailable.');
    }

    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="City-Updates.apk"');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (req.method === 'HEAD') {
      return res.status(200).end();
    }

    const apk = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Length', apk.length);
    return res.status(200).send(apk);
  } catch {
    return res.status(502).send('Unable to fetch APK. Please try again later.');
  }
}
