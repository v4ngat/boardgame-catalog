//  обрано Express, бо він сам роздає статичні файли і розбирає параметр шляху :id, тому коду менше, ніж з модулем http
const path = require('path');
const express = require('express');
const games = require('./games.json');

const app = express();
const PORT = 3000;

// GET /api/games - увесь каталог ігор; res.json() сам ставить Content-Type: application/json
app.get('/api/games', (req, res) => {
    res.json(games);
});

// GET /api/games/:id - одна гра або 404 з JSON-повідомленням
app.get('/api/games/:id', (req, res) => {
    const game = games.find(item => String(item.id) === req.params.id);
    if (!game) return res.status(404).json({ error: 'Гру не знайдено' });
    res.json(game);
});

// папку server/ (код сервера і node_modules) назовні не віддаємо
app.use('/server', (req, res) => res.status(404).json({ error: 'Не знайдено' }));
// клієнтська частина з попередніх практикумів лежить у корені проєкту, на рівень вище за server/
app.use(express.static(path.join(__dirname, '..')));

// будь-який інший шлях - 404 з JSON, а не порожня відповідь
app.use((req, res) => {
    res.status(404).json({ error: 'Не знайдено' });
});

app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));