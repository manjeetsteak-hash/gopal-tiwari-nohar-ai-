# Gopal Tiwari Nohar AI — Node.js server

यह ऐप अब Cloudflare Worker पर निर्भर नहीं है। Backend Node.js के built-in HTTP server पर है; कोई Express/Wrangler runtime आवश्यक नहीं।

## Local run
1. Node.js 20+ install करें।
2. Repository clone करके `npm install` चलाएँ।
3. Server environment में `GEMINI_API_KEY` सेट करें। API key केवल server host के Environment/Secrets में रखें।
4. `ALLOWED_ORIGINS` में PWA का पूरा HTTPS origin जोड़ें। उदाहरण: `https://your-app.example`
5. `npm start` चलाएँ; default port 3000 है। Health: `/health`

## Free Node hosting पर
ऐसा host चुनें जो persistent Node.js web service, environment variables और HTTPS custom/public URL देता हो। Build command `npm install && npm test && npm run build:www`, start command `npm start`, Node version 20+ रखें।
Environment variables:
- `GEMINI_API_KEY`: Gemini API key (केवल server secret)
- `ALLOWED_ORIGINS`: comma-separated PWA origins
- `PORT`: host द्वारा दिया गया port; server इसे अपने-आप पढ़ता है
- `TRUST_PROXY=true`: केवल तब जब host का trusted reverse proxy client IP header set करता हो

Free hosts sleep/usage limits लगा सकते हैं। यह host-specific है; deploy करने से पहले उसकी current free-tier शर्तें जाँचें।

## Android API URL
Android WebView का origin `capacitor://localhost` होता है। Node server को इसे CORS में अनुमति दी गई है। APK के लिए public Node server URL build के समय दें:
`NOHAI_API_ORIGIN=https://your-node-host.example npm run android:sync`
इस URL में trailing slash न दें। यह public server address है, secret नहीं। फिर Android APK build करें।

## Checks
- `npm test`: HTTP/security regression tests और release checks
- `npm run build:www`: PWA assets को `www/` में बनाता है
- `npm start`: Node server शुरू करता है

API key को GitHub source, Android APK, browser storage, app logs या chat में कभी न रखें।