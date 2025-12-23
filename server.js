require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());

const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const MODEL_NAME = "gemini-2.5-flash"; 

app.post('/api/translate', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) return res.status(400).json({ error: 'Нет текста' });

        const model = genAI.getGenerativeModel({ model: MODEL_NAME });

        // Обновленный промпт
        const prompt = `
            You are a professional English-Russian translator helper.
            Translate: "${text}" from English to Russian.

            Logic:
            1. If the input is a single word or short idiom: provide a comprehensive list of synonyms and meanings (up to 8 variants if relevant).
            2. If the input is a sentence or long text: provide 1 or 2 most natural translation variations.
            
            Return ONLY a valid JSON object.
            Format:
            {
                "variants": ["translation 1", "translation 2", "translation 3"]
            }
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let jsonString = response.text();

        // Очистка от markdown
        jsonString = jsonString.replace(/```json/g, '').replace(/```/g, '').trim();

        const data = JSON.parse(jsonString);
        res.json(data);

    } catch (error) {
        console.error('Gemini Error:', error);
        // Возвращаем 500, чтобы фронтенд понял, что нужно использовать Fallback
        res.status(500).json({ error: 'Translation failed' });
    }
});

app.listen(port, () => {
    console.log(`WordFlow Server running at http://localhost:${port}`);
});