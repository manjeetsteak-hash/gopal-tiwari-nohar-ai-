# Gopal Tiwari Nohar AI — Cloudflare पर deploy

## पहले से बने हुए GitHub Secrets
इस repository में GitHub → Settings → Secrets and variables → Actions में ये तीन secrets मौजूद होने चाहिए:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `GEMINI_API_KEY`

Gemini की पुरानी API key ही `GEMINI_API_KEY` secret में रखें। उसे code या chat में न डालें।

## Deploy
1. GitHub repository खोलें: https://github.com/manjeetsteak-hash/gopal-tiwari-nohar-ai-
2. Actions टैब खोलें और **Deploy Gopal Tiwari Nohar AI to Cloudflare** workflow चुनें।
3. **Run workflow** दबाएँ। Main branch चुनकर पुष्टि करें।
4. Workflow पहले app की जाँच और PWA build करेगा, फिर Cloudflare Worker deploy करेगा और Gemini key को Worker secret के रूप में सेट करेगा।
5. पूरा होने पर ऐप खोलें: https://nohar-ai-api.manjeetsteak.workers.dev
6. Health जाँच: https://nohar-ai-api.manjeetsteak.workers.dev/health — इसमें `providers.gemini: true` दिखना चाहिए।

नई commit main पर push होने पर deploy अपने-आप भी चलेगा। Android app से Worker को `capacitor://localhost` origin के जरिए कॉल किया जाएगा।

API key केवल Cloudflare Worker secret में रहती है। इसे frontend, GitHub source code या किसी से chat में साझा न करें।
