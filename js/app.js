const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=1';
const apiGamesList = document.querySelector('#api-games-list');
const apiGamesCount = document.querySelector('#api-games-count');
const apiLoading = document.querySelector('#api-loading');
const apiError = document.querySelector('#api-error');
const refreshButton = document.querySelector('#refresh-games');

// завантаження ігор з API https://jsonplaceholder.typicode.com/
async function loadData() {
    apiLoading.hidden = false;
    apiError.textContent = '';
    refreshButton.disabled = true;
    try {
        const response = await fetch(API_URL, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Код ${response.status}`);
        }
        const data = await response.json();
        console.log(data);
        renderGames(data, apiGamesList, apiGamesCount);
    } catch (error) {
        apiError.textContent = 'Не вдалося завантажити ігри. Спробуйте ще раз.';
        console.error(error);
    } finally {
        apiLoading.hidden = true;
        refreshButton.disabled = false;
    }
}

// повторний запит без перезавантаження сторінки
refreshButton.addEventListener('click', loadData);
loadData();
