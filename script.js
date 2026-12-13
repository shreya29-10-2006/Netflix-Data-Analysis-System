
// ==========================================
// 1. LOAD DASHBOARD SUMMARY
// ==========================================

async function loadNetflixData() {
    try {
        const response = await fetch("/api/summary");
        const data = await response.json();

        document.getElementById("totalTitles").textContent =
            data.total_titles.toLocaleString();

        document.getElementById("totalMovies").textContent =
            data.total_movies.toLocaleString();

        document.getElementById("totalShows").textContent =
            data.total_tv_shows.toLocaleString();

        document.getElementById("totalCountries").textContent =
            data.total_countries.toLocaleString();

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}


// ==========================================
// 2. CREATE CHARTS
// ==========================================

async function createChart(
    url,
    canvasId,
    chartType,
    label,
    horizontal = false
) {
    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Could not load chart data");
        }

        const data = await response.json();

        new Chart(document.getElementById(canvasId), {
            type: chartType,

            data: {
                labels: data.labels,

                datasets: [{
                    label: label,
                    data: data.values,

                    backgroundColor: [
                        "#e50914",
                        "#f5c518",
                        "#2196f3",
                        "#4caf50",
                        "#9c27b0",
                        "#ff9800",
                        "#00bcd4",
                        "#795548",
                        "#607d8b",
                        "#e91e63"
                    ],

                    borderWidth: 1
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: horizontal ? "y" : "x",

                plugins: {
                    legend: {
                        labels: {
                            color: "#ffffff"
                        }
                    }
                },

                scales: chartType === "pie" ? {} : {
                    x: {
                        ticks: { color: "#dddddd" },
                        grid: { color: "#444444" }
                    },

                    y: {
                        ticks: { color: "#dddddd" },
                        grid: { color: "#444444" }
                    }
                }
            }
        });

    } catch (error) {
        console.error("Chart error:", error);
    }
}


// ==========================================
// 3. SEARCH NETFLIX TITLES
// ==========================================

async function searchNetflix() {
    const query =
        document.getElementById("searchInput").value.trim();

    const resultsContainer =
        document.getElementById("searchResults");

    if (!query) {
        resultsContainer.textContent =
            "Please enter a movie or TV show name.";
        return;
    }

    resultsContainer.textContent = "Searching...";

    try {
        const response = await fetch(
            "/api/search?q=" + encodeURIComponent(query)
        );

        if (!response.ok) {
            throw new Error("Search request failed");
        }

        const results = await response.json();

        if (results.length === 0) {
            resultsContainer.textContent = "No titles found.";
            return;
        }

        resultsContainer.innerHTML = "";

        results.forEach(movie => {
            const card = document.createElement("div");
            card.className = "result-card";

            const title = document.createElement("h3");
            title.textContent = movie.title;

            const details = document.createElement("p");
            details.textContent =
                `${movie.type} | ${movie.release_year} | Rating: ${movie.rating || "Not available"}`;

            const genre = document.createElement("p");
            genre.textContent =
                "Genre: " + (movie.listed_in || "Not available");

            const description = document.createElement("p");
            description.textContent =
                movie.description || "Description not available.";

            card.append(title, details, genre, description);
            resultsContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Search error:", error);
        resultsContainer.textContent =
            "Something went wrong. Please try again.";
    }
}


// ==========================================
// 4. ML-BASED RECOMMENDATIONS
// ==========================================

async function getRecommendations() {
    const title =
        document.getElementById("recommendInput").value.trim();

    const results =
        document.getElementById("recommendResults");

    if (!title) {
        results.textContent = "Please enter a movie or TV show name.";
        return;
    }

    results.textContent = "Finding recommendations...";

    try {
        const response = await fetch(
            `/api/recommend?title=${encodeURIComponent(title)}`
        );

        const data = await response.json();

        if (!response.ok) {
            results.textContent =
                data.error || "No recommendations found.";
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            results.textContent = "No recommendations found.";
            return;
        }

        results.innerHTML = "";

        data.forEach(movie => {
            const card = document.createElement("div");
            card.className = "recommendation-card";

            const heading = document.createElement("h3");
            heading.textContent = movie.title || movie.Title || "Untitled";

            const similarity = Number(movie.similarity);
            const percentage = Number.isFinite(similarity)
                ? (similarity * 100).toFixed(1) + "%"
                : "Not available";

            const score = document.createElement("p");
            score.textContent = "Similarity: " + percentage;

            card.append(heading, score);
            results.appendChild(card);
        });

    } catch (error) {
        console.error("Recommendation error:", error);
        results.textContent =
            "Something went wrong. Please try again.";
    }
}


// ==========================================
// 5. GENRE-BASED RECOMMENDATIONS
// ==========================================

async function getGenreRecommendations() {
    const genre =
        document.getElementById("genreSelect").value;

    const resultsDiv =
        document.getElementById("genreResults");

    if (!genre) {
        resultsDiv.textContent = "Please select a genre.";
        return;
    }

    resultsDiv.textContent = "Loading titles...";

    try {
        const response = await fetch(
            `/api/genre-recommend?genre=${encodeURIComponent(genre)}`
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.textContent =
                data.error || "No titles found.";
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            resultsDiv.textContent = "No titles found.";
            return;
        }

        resultsDiv.innerHTML = "";

        data.forEach(movie => {
            const card = document.createElement("div");
            card.className = "result-card";

            const title = document.createElement("h3");
            title.textContent = movie.title;

            const details = document.createElement("p");
            details.textContent =
                `${movie.type} | ${movie.release_year} | ${movie.rating}`;

            const genres = document.createElement("p");
            genres.textContent = "Genre: " + movie.listed_in;

            const description = document.createElement("p");
            description.textContent =
                movie.description || "Description not available.";

            card.append(title, details, genres, description);
            resultsDiv.appendChild(card);
        });

    } catch (error) {
        console.error("Genre error:", error);
        resultsDiv.textContent =
            "Something went wrong. Please try again.";
    }
}


// ==========================================
// 6. ADVANCED FILTERS
// ==========================================

async function applyFilters() {
    const type =
        document.getElementById("filterType").value;

    const year =
        document.getElementById("filterYear").value.trim();

    const rating =
        document.getElementById("filterRating").value;

    const genre =
        document.getElementById("filterGenre").value.trim();

    const resultsDiv =
        document.getElementById("filterResults");

    if (year && !/^\d{4}$/.test(year)) {
        resultsDiv.textContent =
            "Please enter a valid four-digit release year.";
        return;
    }

    resultsDiv.textContent = "Applying filters...";

    const params = new URLSearchParams();

    if (type) params.append("type", type);
    if (year) params.append("year", year);
    if (rating) params.append("rating", rating);
    if (genre) params.append("genre", genre);

    try {
        const response = await fetch(
            "/api/filter?" + params.toString()
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.textContent =
                data.error || "Unable to apply filters.";
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            resultsDiv.textContent =
                "No titles found. Try different filters.";
            return;
        }

        resultsDiv.innerHTML = "";

        const count = document.createElement("h3");
        count.textContent =
            `Found ${data.length} titles (maximum 50 displayed)`;

        resultsDiv.appendChild(count);

        data.forEach(movie => {
            const card = document.createElement("div");
            card.className = "result-card";

            const title = document.createElement("h3");
            title.textContent = movie.title;

            const details = document.createElement("p");
            details.textContent =
                `${movie.type} | ${movie.release_year} | Rating: ${movie.rating || "Not available"}`;

            const genres = document.createElement("p");
            genres.textContent =
                "Genre: " + (movie.listed_in || "Not available");

            const description = document.createElement("p");
            description.textContent =
                movie.description || "Description not available.";

            card.append(title, details, genres, description);
            resultsDiv.appendChild(card);
        });

    } catch (error) {
        console.error("Filter error:", error);
        resultsDiv.textContent =
            "Something went wrong. Please try again.";
    }
}


// ==========================================
// 7. CLEAR FILTERS
// ==========================================

function clearFilters() {
    document.getElementById("filterType").value = "";
    document.getElementById("filterYear").value = "";
    document.getElementById("filterRating").value = "";
    document.getElementById("filterGenre").value = "";

    document.getElementById("filterResults").innerHTML = "";
}


// ==========================================
// 8. SEARCH USING ENTER KEY
// ==========================================

document.getElementById("searchInput").addEventListener(
    "keydown",
    function(event) {
        if (event.key === "Enter") {
            searchNetflix();
        }
    }
);


// ==========================================
// 9. LOAD DASHBOARD FEATURES
// ==========================================

loadNetflixData();

createChart(
    "/api/type-data",
    "typeChart",
    "pie",
    "Number of Titles"
);

createChart(
    "/api/genre-data",
    "genreChart",
    "bar",
    "Titles by Genre",
    true
);

createChart(
    "/api/country-data",
    "countryChart",
    "bar",
    "Titles by Country",
    true
);

createChart(
    "/api/year-data",
    "yearChart",
    "line",
    "Titles by Release Year"
);
