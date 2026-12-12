console.log('script.js підключено') // перевірка підключення до сторінки
// Даний нам масив ігор який має title (назву), мінімальну та максимальну кількість гравців (minPlayers та maxPlayers - відповідно)
const games = [
    { title: 'Аліас', minPlayers: 4, maxPlayers: 16, genre: 'Сімейна' },
    { title: 'Магія слів', minPlayers: 2, maxPlayers: 4, genre: 'Дитяча' },
    { title: 'Зона. Таємниці Чорнобиля', minPlayers: 1, maxPlayers: 4, genre: 'Пригодницька' },
    { title: 'Кодові імена: Гра слів', minPlayers: 2, maxPlayers: 8, genre: 'Для вечірок' },
    { title: 'Острів котів', minPlayers: 1, maxPlayers: 4, genre: 'Стратегія' }];
// рендер ігор, отриманих через API. Локальний список тепер рендерить компонент GameCard (Vue, кінець файлу)
function renderGames(games, container, gamesCount) {
    container.innerHTML = '';
    games.forEach(game => {
        const card = document.createElement('article');
        card.classList.add('game-card');
        const title = document.createElement('h3');
        const p = document.createElement('p');
        title.textContent = game.title;

        p.textContent = game.completed ? 'Вже зіграно' : 'Ще не зіграно';
        if (game.completed) card.classList.add('played');

        card.append(title, p);
        container.append(card);
    });
    gamesCount.textContent = `Ігор у списку: ${games.length}`;
}
// Перевірка на те: чи гра розрахована на n гравців. True, якщо n у діапазоні min-max
const fitsPlayers = (game, n) => n >= game.minPlayers && n <= game.maxPlayers;
// Проходить по всіх іграх, виводить, які підходять для n гравців, а які ні. Також повертає кількість ігор, що підходять
function showGames (n){
    console.log(`Ігри для ${n} гравців: `);
    let count = 0;
    for (const game of games) {
        if (fitsPlayers(game, n)) {
            console.log(`  + ${game.title} (${game.minPlayers}–${game.maxPlayers})`);
            count++;
        } else {
            console.log(`  - ${game.title} не підходить (${game.minPlayers}–${game.maxPlayers})`);
        }
    }
    console.log(`Підходить ${count} з ${games.length} ігор`);
    return count;
}
// Виклики для перевірки
showGames(1);
showGames(2);
showGames(4);
showGames(8);
showGames(16);
console.log('Аліас на 3 гравців?', fitsPlayers(games[0], 3));
const filtersForm = document.querySelector('.filters-form');
const playersSelect = document.querySelector('#players-count');
const addForm = document.querySelector('#add-game-form');
const titleInput = document.querySelector('#game-title');
const minInput = document.querySelector('#game-min-players');
const maxInput = document.querySelector('#game-max-players');
const genreSelect = document.querySelector('#game-genre');
const formError = document.querySelector('#form-error');
// передає обрану кількість гравців у стан Vue, далі список фільтрує computed visibleGames
function applyFilter() {
    catalog.players = Number(playersSelect.value);
}
// перевірка на minPlayers <= maxPlayers, інакше помилка
function checkPlayersRange() {
    const ok = minInput.value === '' || maxInput.value === ''
        || Number(minInput.value) <= Number(maxInput.value);
    formError.textContent = ok ? '' : 'Мінімальна кількість гравців не може бути більшою за максимальну';
    return ok;
}
// input на полях кількості гравців миттєва перевірка
minInput.addEventListener('input', checkPlayersRange);
maxInput.addEventListener('input', checkPlayersRange);
playersSelect.addEventListener('change', applyFilter);
filtersForm.addEventListener('submit', event => {
    event.preventDefault();
    applyFilter();
});
// submit форми додавання
// додає гру в стан Vue, список перемальовується сам
addForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!checkPlayersRange()) return;
    const newGame = {
        title: titleInput.value.trim(),
        minPlayers: Number(minInput.value),
        maxPlayers: Number(maxInput.value),
        genre: genreSelect.value,
    };
    catalog.games.push({ ...newGame, id: Date.now() });
    addForm.reset();
});
// КП10: обрано будо Vue 3, бо він підключається одним тегом <script> без збірки,
// а шаблон списку можна написати прямо в index.html звичайним HTML

// GameCard: картка однієї гри, дані отримує лише через props, без глобальних змінних
const GameCard = {
    props: ['title', 'minPlayers', 'maxPlayers', 'genre'],
    emits: ['filter'],
    template: `
        <article class="game-card">
            <h3>{{ title }}</h3>
            <span class="players-badge">{{ minPlayers }}–{{ maxPlayers }} гравців</span>
            <p>Жанр: <button type="button" class="genre-tag" @click="$emit('filter', genre)">{{ genre }}</button></p>
        </article>`
};

const catalog = Vue.createApp({
    components: { GameCard },
    data() {
        return {
            // стартові ігри беремо з масиву games (КП6), id потрібен для :key
            games: games.map((game, i) => ({ ...game, id: i + 1 })),
            genre: '',
            players: 0
        };
    },
    computed: {
        // перераховується сам, коли змінюється games, genre або players
        visibleGames() {
            return this.games.filter(game =>
                (!this.genre || game.genre === this.genre)
                && (!this.players || fitsPlayers(game, this.players)));
        }
    },
    methods: {
        // подія filter від GameCard: запам'ятовуємо жанр
        filterByGenre(genre) {
            this.genre = genre;
        }
    }
}).mount('#games');
