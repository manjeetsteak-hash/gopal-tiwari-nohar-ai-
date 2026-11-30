# Gopal Tiwari Nohar AI — स्थानीय Node.js पर चलाएँ

यह तरीका केवल अपने कंप्यूटर पर परीक्षण के लिए है। सार्वजनिक ऐप की hosting Cloudflare Workers पर ही रहती है।

## आवश्यक चीज़ें
- Node.js 20 या नया
- Git

## चलाने के चरण
1. GitHub repository clone या ZIP डाउनलोड करें।
2. repository folder में terminal खोलें।
3. dependencies इंस्टॉल करें: `npm install`
4. PWA files बनाएँ: `npm run build:www`
5. local static preview चलाएँ: `npm run web:serve`
6. terminal में दिखा local URL ब्राउज़र में खोलें।

## AI Worker
AI chat और image generation के लिए deployed Cloudflare Worker इस्तेमाल होता है:
https://nohar-ai-api.manjeetsteak.workers.dev

Gemini API key केवल Cloudflare Worker secret में रखी जाती है। उसे frontend, repository, local browser storage या chat में न डालें।

## मुख्य live links
- App: https://nohar-ai-api.manjeetsteak.workers.dev/
- Health: https://nohar-ai-api.manjeetsteak.workers.dev/health
- Models: https://nohar-ai-api.manjeetsteak.workers.dev/api/models

Hosting बदलने, paid service जोड़ने या Render का उपयोग करने की कोई आवश्यकता नहीं है।
