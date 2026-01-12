const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const CITY = 'Seoul';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

export async function getCurrentWeather() {
    try {
        const url = `${BASE_URL}?q=${CITY}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('Weather data fetch failed');
        }

        const data = await response.json();

        const rainMm = data.rain?.['1h'] || 0;
        const rainIntensity = Math.min(rainMm / 10, 1);

        const snowMm = data.snow?.['1h'] || 0;
        const snowIntensity = Math.min(snowMm / 10, 1);

       return {
            rainIntensity , //0.0 ~ 0.9 조절하여 테스트
            snowIntensity , //0.0 ~ 0.9 조절하여 테스트
            // windSpeed : 3, //테스트시 사용
            windSpeed: data.wind?.speed || 0,        // API값 
            cloudiness: data.clouds?.all || 0,       // 0-100%
            temp: data.main.temp,
            description: data.weather[0]?.description,
        };
    } catch (error) {
        console.error('Weather API Error:', error);
        return {
            rainIntensity: 0,
            snowIntensity: 0,
            error: error.message,
        };
    }
}