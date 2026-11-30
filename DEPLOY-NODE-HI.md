# Gopal Tiwari Nohar AI — Node.js पर चलाने और Render पर deploy करने के निर्देश

## अपने कंप्यूटर पर चलाएँ
1. Node.js 20 या नया और Git इंस्टॉल करें।
2. GitHub से यह repository डाउनलोड/clone करें।
3. टर्मिनल में repository फ़ोल्डर खोलें।
4. `npm install`
5. `npm run build:www`
6. `GEMINI_API_KEY` नाम का environment variable सेट करें। Windows PowerShell में: `$env:GEMINI_API_KEY="अपनी-key"`; macOS/Linux में: `export GEMINI_API_KEY="अपनी-key"`
7. `npm start` चलाएँ और ब्राउज़र में `http://localhost:3000` खोलें।

## Render की मुफ़्त hosting
1. https://render.com पर GitHub से साइन इन करें।
2. New + → Blueprint चुनें और इस repository को connect करें। Render `render.yaml` पढ़कर Node web service बनाएगा।
3. Service के Environment में `GEMINI_API_KEY` जोड़ें। `APP_ORIGIN` में deploy होने के बाद मिले ऐप का पूरा HTTPS URL डालें (जैसे `https://gopal-tiwari-nohar-ai.onrender.com`)।
4. Deploy पूरा होने पर `/health` खोलें। `providers.gemini: true` दिखना चाहिए।
5. Render की free service कुछ समय उपयोग न होने पर sleep हो सकती है; पहली request शुरू होने में देर लग सकती है।

API key कभी GitHub code, ऐप या chat में न डालें। इसे केवल Render Environment में रखें।
