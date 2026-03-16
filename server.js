const express = require("express");
const multer = require("multer");
const pdf = require("pdf-parse");
const fs = require("fs");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
// Создайте папку 'public' и положите туда index.html и play.html
app.use(express.static("public"));

const upload = multer({ dest: "uploads/" });

let quizData = [];

app.post("/upload", upload.single("pdf"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "Файл не загружен" });

        const dataBuffer = fs.readFileSync(req.file.path);
        const data = await pdf(dataBuffer);
        
        // Очищаем текст от пустых строк и лишних пробелов
        const lines = data.text.split("\n").map(line => line.trim()).filter(line => line.length > 0);

        quizData = [];
        // Логика: Вопрос + 3 варианта + 1 правильный ответ = 5 строк
        for (let i = 0; i < lines.length; i += 5) {
            if (lines[i + 4]) { // Проверяем, хватает ли строк для полного вопроса
                quizData.push({
                    question: lines[i],
                    options: [lines[i+1], lines[i+2], lines[i+3]],
                    answer: lines[i+4]
                });
            }
        }

        // Удаляем временный файл
        fs.unlinkSync(req.file.path);

        res.json({ status: "success", count: quizData.length });
    } catch (err) {
        res.status(500).json({ error: "Ошибка при чтении PDF" });
    }
});

app.get("/quiz", (req, res) => {
    res.json(quizData);
});

app.listen(3000, () => console.log("Сервер: http://localhost:3000"));