
// ==========================================
// 1. LOAD DASHBOARD SUMMARY
// ==========================================

async function loadNetflixData() {
    try {
        const response = await fetch("/api/summary");

        if (!response.ok) {
            throw new Error("Summary loading failed");
        }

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

async function createChart(url, canvasId, chartType, label, horizontal = false) {
    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Chart loading failed");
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
                        ticks: {
                            color: "#dddddd"
                        },
                        grid: {
                            color: "#444444"
                        }
                    },

                    y: {
                        ticks: {
                            color: "#dddddd"
                        },
                        grid: {
                            color: "#444444"
                        }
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

    const query = document.getElementById("searchInput").value.trim();
    const results = document.getElementById("searchResults");

    if (!query) {
        results.textContent = "Please enter a movie or TV show name.";
        return;
    }

    results.textContent = "Searching...";

    try {
        const response = await fetch(
            "/api/search?q=" + encodeURIComponent(query)
        );

        const data = await response.json();

        if (!response.ok || data.length === 0) {
            results.textContent = "No titles found.";
            return;
        }

        results.innerHTML = "";

        data.forEach(movie => {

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

            results.appendChild(card);
        });

    } catch (error) {
        console.error("Search error:", error);
        results.textContent = "Something went wrong. Please try again.";
    }
}


// ==========================================
// 4. ML-BASED RECOMMENDATIONS
// ==========================================

async function getRecommendations() {

    const title = document.getElementById("recommendInput").value.trim();
    const results = document.getElementById("recommendResults");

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

        if (!response.ok || !Array.isArray(data) || data.length === 0) {
            results.textContent =
                data.error || "No recommendations found.";
            return;
        }

        results.innerHTML = "";

        data.forEach(movie => {

            const card = document.createElement("div");
            card.className = "recommendation-card";

            const heading = document.createElement("h3");
            heading.textContent =
                movie.title || movie.Title || "Untitled";

            const similarity = Number(movie.similarity);

            const score = document.createElement("p");

            score.textContent = Number.isFinite(similarity)
                ? `Similarity: ${(similarity * 100).toFixed(1)}%`
                : "Similarity: Not available";

            card.append(heading, score);

            results.appendChild(card);
        });

    } catch (error) {
        console.error("Recommendation error:", error);
        results.textContent = "Something went wrong. Please try again.";
    }
}


// ==========================================
// 5. GENRE-BASED RECOMMENDATIONS
// ==========================================

async function getGenreRecommendations() {

    const genre = document.getElementById("genreSelect").value;
    const results = document.getElementById("genreResults");

    if (!genre) {
        results.textContent = "Please select a genre.";
        return;
    }

    results.textContent = "Loading titles...";

    try {
        const response = await fetch(
            `/api/genre-recommend?genre=${encodeURIComponent(genre)}`
        );

        const data = await response.json();

        if (!response.ok || !Array.isArray(data) || data.length === 0) {
            results.textContent =
                data.error || "No titles found.";
            return;
        }

        results.innerHTML = "";

        data.forEach(movie => {

            const card = document.createElement("div");
            card.className = "result-card";

            const title = document.createElement("h3");
            title.textContent = movie.title;

            const details = document.createElement("p");
            details.textContent =
                `${movie.type} | ${movie.release_year} | ${movie.rating || "Not available"}`;

            const genres = document.createElement("p");
            genres.textContent =
                "Genre: " + (movie.listed_in || "Not available");

            const description = document.createElement("p");
            description.textContent =
                movie.description || "Description not available.";

            card.append(title, details, genres, description);

            results.appendChild(card);
        });

    } catch (error) {
        console.error("Genre error:", error);
        results.textContent = "Something went wrong. Please try again.";
    }
}


// ==========================================
// 6. ADVANCED FILTERS
// ==========================================

async function applyFilters() {

    const type = document.getElementById("filterType").value;
    const year = document.getElementById("filterYear").value.trim();
    const rating = document.getElementById("filterRating").value;
    const genre = document.getElementById("filterGenre").value.trim();

    const results = document.getElementById("filterResults");

    if (year && !/^\d{4}$/.test(year)) {
        results.textContent = "Please enter a valid four-digit year.";
        return;
    }

    results.textContent = "Applying filters...";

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
            results.textContent =
                data.error || "Unable to apply filters.";
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            results.textContent = "No matching titles found.";
            return;
        }

        results.innerHTML = "";

        const count = document.createElement("h3");
        count.textContent =
            `Found ${data.length} titles (maximum 50 displayed)`;

        results.appendChild(count);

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

            results.appendChild(card);
        });

    } catch (error) {
        console.error("Filter error:", error);
        results.textContent = "Something went wrong. Please try again.";
    }
}


// ==========================================
// 7. CLEAR FILTERS
// ==========================================

function clearFilters() {

    document.getElementById("filterType").selectedIndex = 0;
    document.getElementById("filterYear").value = "";
    document.getElementById("filterRating").selectedIndex = 0;
    document.getElementById("filterGenre").value = "";

    document.getElementById("filterResults").innerHTML = "";

    console.log("Filters cleared successfully!");
}


// ==========================================
// 8. DOWNLOAD FILTERED RESULTS AS CSV
// ==========================================

function downloadCSV() {

    const results = document.querySelectorAll(
        "#filterResults .result-card"
    );

    if (results.length === 0) {
        alert("Please apply filters before downloading!");
        return;
    }

    let csv = "Title,Type,Release Year,Rating,Genre,Description\n";

    results.forEach(card => {

        const values = Array.from(
            card.querySelectorAll("h3, p")
        ).map(element => element.textContent.trim());

        const title = values[0] || "";
        const details = values[1] || "";
        const genre = values[2] || "";
        const description = values[3] || "";

        const parts = details.split("|").map(x => x.trim());

        const row = [
            title,
            parts[0] || "",
            parts[1] || "",
            (parts[2] || "").replace("Rating:", "").trim(),
            genre.replace("Genre:", "").trim(),
            description
        ];

        csv += row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",") + "\n";
    });

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const link = document.createElement("a");

    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = "Netflix_Filtered_Titles.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}


// ==========================================
// 9. SEARCH USING ENTER KEY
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
// 10. LOAD DASHBOARD FEATURES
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

// NEW: MOVIE RATING ANALYSIS CHART
createChart(
    "/api/rating-data",
    "ratingChart",
    "bar",
    "Netflix Titles by Rating",
    true
);
