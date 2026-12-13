console.log('script.js підключено') // перевірка підключення до сторінки
// Модель гри: id (унікальний ключ), title (назва), minPlayers і maxPlayers (кількість гравців), genre (жанр), played (чи вже зіграно),
// duration (тривалість партії, хв) і owned (чи є гра в колекції) - потрібні для маршрутів /games/:id і /owned
const games = [
    { id: 1, title: 'Аліас', minPlayers: 4, maxPlayers: 16, genre: 'Сімейна', played: false, duration: 45, owned: true },
    { id: 2, title: 'Магія слів', minPlayers: 2, maxPlayers: 4, genre: 'Дитяча', played: false, duration: 30, owned: false },
    { id: 3, title: 'Зона. Таємниці Чорнобиля', minPlayers: 1, maxPlayers: 4, genre: 'Пригодницька', played: false, duration: 120, owned: false },
    { id: 4, title: 'Кодові імена: Гра слів', minPlayers: 2, maxPlayers: 8, genre: 'Для вечірок', played: false, duration: 15, owned: true },
    { id: 5, title: 'Острів котів', minPlayers: 1, maxPlayers: 4, genre: 'Стратегія', played: false, duration: 75, owned: true }];
// рендер ігор, отриманих через API. Локальний список тепер рендерить компонент GameCard (Vue, кінець файлу)
function renderGames(games, container, gamesCount) {
    container.replaceChildren(); // очищення віл innerHTML; назви з API нижче вставляються лише через textContent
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
        id: Date.now(),
        title: titleInput.value.trim(),
        minPlayers: Number(minInput.value),
        maxPlayers: Number(maxInput.value),
        genre: genreSelect.value,
        played: false,
    };
    catalog.addGame(newGame);
    addForm.reset();
});
// читає ігри з localStorage; null, якщо даних ще немає або рядок пошкоджений
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem('boardgames');
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return null;
    }
}

// Схема IndexedDB: база BoardgameCatalog, версія 1, одне сховище games, keyPath id (той самий id, що в моделі гри)

// відкриває базу; при першому відкритті (onupgradeneeded) створює сховище games
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('BoardgameCatalog', 1);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('games')) {
                db.createObjectStore('games', { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}
// додає гру; put, а не add, бо put не падає, якщо запис з таким id уже є
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('games', 'readwrite');
        tx.objectStore('games').put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
// оновлює гру: той самий put з наявним id перезаписує запис, а не створює дублікат
function updateItem(item) {
    return addItem(item);
}
// читає всі ігри зі сховища
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('games', 'readonly');
        const request = tx.objectStore('games').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}
// видаляє гру за id
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('games', 'readwrite');
        tx.objectStore('games').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
// одноразова міграція: якщо сховище порожнє, переносимо ігри з localStorage (або стартовий масив games)
async function migrateFromLocalStorage() {
    if (localStorage.getItem('gamesMigrated')) return;
    const stored = await getAllItems();
    if (stored.length === 0) {
        for (const game of loadFromLocalStorage() ?? games) {
            await addItem(game);
        }
    }
    localStorage.setItem('gamesMigrated', 'true');
}

// КП10: обрано будо Vue 3, бо він підключається одним тегом <script> без збірки,
// а шаблон списку можна написати прямо в index.html звичайним HTML
// КП12: для варіанта 4 обрано CSS-анімацію: «гра дня» пульсує через @keyframes, а фільтр плавно ховає й показує картки
// КП13: обрано hash-роутинг (location.hash і подія hashchange): працює без налаштування сервера, а F5 на будь-якому маршруті нічого не ламає
// GameCard: картка однієї гри, дані отримує лише через props, без глобальних змінних
const GameCard = {
    props: ['id', 'title', 'minPlayers', 'maxPlayers', 'genre', 'played', 'featured'],
    emits: ['filter', 'toggle', 'remove'],
    // КП15: title виводимо тільки через {{ }} (Vue ставить його як textContent), без v-html: назву гри вводить користувач
    template: `
            <article class="game-card" :class="{ played, featured }">
            <h3><a :href="'#/games/' + id" data-link>{{ title }}</a></h3>
            <span class="players-badge">{{ minPlayers }}–{{ maxPlayers }} гравців</span>
            <span v-if="featured" class="featured-badge">Гра дня</span>
            <p>Жанр: <button type="button" class="genre-tag" @click="$emit('filter', genre)">{{ genre }}</button></p>
            <p>
                <button type="button" class="genre-tag" @click="$emit('toggle')">{{ played ? 'Вже зіграно' : 'Ще не зіграно' }}</button>
                <button type="button" class="genre-tag" @click="$emit('remove')">Видалити</button>
            </p>
        </article>`
};

const catalog = Vue.createApp({
    components: { GameCard },
    data() {
        return {
            // ігри завантажуються з IndexedDB у mounted()
            games: [],
            genre: '',
            players: 0,
            dbError: '',
            animationPaused: false,
            // поточна сторінка SPA назва view і параметри маршруту (їх заповнює роутер у кінці файлу)
            page: { view: 'list', params: {} }
        };
    },
    computed: {
        // перераховується сам, коли змінюється games, genre або players
        visibleGames() {
            return this.games.filter(game =>
                (!this.genre || game.genre === this.genre)
                && (!this.players || fitsPlayers(game, this.players)));
        },
        // список для поточної сторінки: на /owned лише ігри з колекції
        pageGames() {
            return this.page.view === 'owned'
                ? this.visibleGames.filter(game => game.owned)
                : this.visibleGames;
        },
        // гра для сторінки /games/:id: id у хеші - рядок, а в IndexedDB - число
        currentGame() {
            return this.games.find(game => game.id === Number(this.page.params.id));
        },
        // гра дня: береться з ігор, у які ще не грали (якщо таких немає, то з усіх), за номером дня від 1970 року,
        // тому щодня інша і перераховується сама, коли список у IndexedDB змінюється
        gameOfDayId() {
            const notPlayed = this.games.filter(game => !game.played);
            const pool = notPlayed.length ? notPlayed : this.games;
            if (pool.length === 0) return null;
            const day = Math.floor(Date.now() / 86400000);
            return pool[day % pool.length].id;
        }
    },
    methods: {
        // подія filter від GameCard: запам'ятовуємо жанр
        filterByGenre(genre) {
            this.genre = genre;
        },
        // виконує операцію з IndexedDB і після неї заново читає список
        async run(action) {
            try {
                await action();
                this.games = await getAllItems();
            } catch (error) {
                this.dbError = 'Не вдалося відкрити збережені ігри. Можливо, браузер працює в режимі приватного перегляду.';
                console.error(error);
            }
        },
        addGame(game) {
            return this.run(() => addItem(game));
        },
        // «зіграно»: put з тим самим id оновлює наявний запис
        togglePlayed(game) {
            return this.run(() => updateItem({ ...game, played: !game.played }));
        },
        // у колекції на сторінці деталей: так само put з тим самим id
        toggleOwned(game) {
            return this.run(() => updateItem({ ...game, owned: !game.owned }));
        },
        removeGame(id) {
            return this.run(() => deleteItem(id));
        }
    },
    // при старті: міграція з localStorage і перше читання з IndexedDB
    mounted() {
        this.run(migrateFromLocalStorage);
    }
}).mount('#games');
// таблиця маршрутів SPA: шлях після # -> назва view, яку показує шаблон у секції #games
const routes = [
    { path: '/', view: 'list' },
    { path: '/games/:id', view: 'details' },
    { path: '/owned', view: 'owned' },
];
// порівнює шлях з кожним патерном по сегментах; сегмент :id потрапляє в params
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);
    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;
        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}
// читає шлях із хеша і перемикає сторінку у Vue; v-if у шаблоні сам прибирає стару сторінку і малює нову через GameCard
function render() {
    const path = location.hash.slice(1) || '/';
    catalog.page = matchRoute(path) ?? { view: 'notFound', params: {} };
}
// клієнтська навігація: змінюємо лише хеш, тому браузер не завантажує новий документ
function navigate(path) {
    location.hash = path;
}
// не посилання з дата лінк, а виклик navigate(0
document.addEventListener('click', event => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href').slice(1));
});
// *назад* / *вперед* і будь-яка зміна хеша перемальовують сторінку
window.addEventListener('hashchange', render);
render();