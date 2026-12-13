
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
        console.error("Dashboard loading error:", error);
    }
}


// ==========================================
// 2. CREATE CHART FUNCTION
// ==========================================

const chartInstances = {};

async function createChart(url, canvasId, chartType, label, horizontal = false) {
    try {
        const response = await fetch(url);
        const data = await response.json();

        const canvas = document.getElementById(canvasId);

        if (!canvas) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        chartInstances[canvasId] = new Chart(canvas, {
            type: chartType,
            data: {
                labels: data.labels,
                datasets: [{
                    label: label,
                    data: data.values,
                    backgroundColor: [
                        "#E50914", "#B20710", "#831010",
                        "#F5A623", "#E85D75", "#6C3483",
                        "#2874A6", "#148F77", "#D35400",
                        "#566573"
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                indexAxis: horizontal ? "y" : "x",
                plugins: {
                    legend: {
                        display: chartType !== "bar"
                    }
                },
                scales: chartType === "bar" ? {
                    y: {
                        beginAtZero: true
                    }
                } : {}
            }
        });

    } catch (error) {
        console.error("Chart loading error:", canvasId, error);
    }
}


// ==========================================
// 3. SAFE HTML TEXT
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ==========================================
// 4. LOAD MOVIE POSTERS
// ==========================================

async function loadPosters(items, container) {

    const posterImages = container.querySelectorAll("[data-poster-index]");

    await Promise.all(
        Array.from(posterImages).map(async image => {

            const index = Number(image.dataset.posterIndex);
            const item = items[index];

            if (!item || !item.title) return;

            try {
                const response = await fetch(
                    `/api/poster?title=${encodeURIComponent(item.title)}&type=${encodeURIComponent(item.type || "Movie")}`
                );

                if (!response.ok) return;

                const data = await response.json();

                if (data.poster) {
                    image.src = data.poster;
                    image.classList.add("poster-loaded");
                } else {
                    image.classList.add("poster-unavailable");
                }

            } catch (error) {
                console.error("Poster loading error:", item.title, error);
                image.classList.add("poster-unavailable");
            }
        })
    );
}


// ==========================================
// 5. DISPLAY TITLE CARDS WITH POSTERS
// ==========================================

function displayTitleCards(items, container, mode = "normal") {

    container.innerHTML = `
        <div class="poster-grid">
            ${items.map((item, index) => {

                const title = escapeHTML(item.title);
                const type = escapeHTML(item.type);
                const year = escapeHTML(item.release_year ?? "");
                const rating = escapeHTML(item.rating ?? "");
                const genre = escapeHTML(
                    item.listed_in ?? item.genre ?? ""
                );
                const description = escapeHTML(item.description ?? "");

                let extra = "";

                if (mode === "recommendation") {
                    extra = `
                        <p><strong>Similarity:</strong>
                            ${(Number(item.similarity) * 100).toFixed(1)}%
                        </p>
                    `;
                }

                return `
                    <div class="result-card poster-card">

                        <div class="poster-image-container">
                            <img
                                class="movie-poster"
                                data-poster-index="${index}"
                                alt="${title} poster"
                                src="https://placehold.co/300x450/181818/ffffff?text=Loading"
                                loading="lazy"
                            >
                        </div>

                        <div class="poster-details">
                            <h3>${title}</h3>

                            <p><strong>Type:</strong> ${type}</p>
                            <p><strong>Release Year:</strong> ${year}</p>
                            <p><strong>Rating:</strong> ${rating}</p>
                            <p><strong>Genre:</strong> ${genre}</p>

                            ${extra}

                            ${description
                                ? `<p>${description}</p>`
                                : ""
                            }
                        </div>

                    </div>
                `;

            }).join("")}
        </div>
    `;

    loadPosters(items, container);
}


// ==========================================
// 6. SEARCH NETFLIX TITLES
// ==========================================

async function searchNetflix() {

    const query = document.getElementById("searchInput").value.trim();
    const resultsDiv = document.getElementById("searchResults");

    if (!query) {
        resultsDiv.innerHTML = "<p>Please enter a title to search.</p>";
        return;
    }

    resultsDiv.innerHTML = "<p>Searching...</p>";

    try {
        const response = await fetch(
            `/api/search?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok || !data.length) {
            resultsDiv.innerHTML = "<p>No titles found.</p>";
            return;
        }

        displayTitleCards(data, resultsDiv);

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error searching titles.</p>";
        console.error(error);
    }
}


// ==========================================
// 7. MACHINE LEARNING RECOMMENDATIONS
// ==========================================

async function getRecommendations() {

    const title = document.getElementById("recommendInput").value.trim();
    const resultsDiv = document.getElementById("recommendResults");

    if (!title) {
        resultsDiv.innerHTML =
            "<p>Please enter a movie or TV show name.</p>";
        return;
    }

    resultsDiv.innerHTML = "<p>Finding similar titles...</p>";

    try {
        const response = await fetch(
            `/api/recommend?title=${encodeURIComponent(title)}`
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML =
                `<p>${escapeHTML(data.error || "No recommendations found.")}</p>`;
            return;
        }

        if (!data.length) {
            resultsDiv.innerHTML = "<p>No recommendations found.</p>";
            return;
        }

        displayTitleCards(data, resultsDiv, "recommendation");

    } catch (error) {
        resultsDiv.innerHTML =
            "<p>Error loading recommendations.</p>";
        console.error(error);
    }
}


// ==========================================
// 8. GENRE-BASED RECOMMENDATIONS
// ==========================================

async function getGenreRecommendations() {

    const genre = document.getElementById("genreSelect").value;
    const resultsDiv = document.getElementById("genreResults");

    if (!genre) {
        resultsDiv.innerHTML = "<p>Please select a genre.</p>";
        return;
    }

    resultsDiv.innerHTML = "<p>Loading titles...</p>";

    try {
        const response = await fetch(
            `/api/genre-recommend?genre=${encodeURIComponent(genre)}`
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML =
                `<p>${escapeHTML(data.error || "No titles found.")}</p>`;
            return;
        }

        displayTitleCards(data, resultsDiv);

    } catch (error) {
        resultsDiv.innerHTML =
            "<p>Error loading genre recommendations.</p>";
        console.error(error);
    }
}


// ==========================================
// 9. LOAD PREDICTION OPTIONS
// ==========================================

async function loadPredictionOptions() {

    try {
        const response = await fetch("/api/prediction-options");

        if (!response.ok) {
            throw new Error("Could not load prediction options.");
        }

        const data = await response.json();

        const ratingSelect =
            document.getElementById("predictionRating");

        const genreSelect =
            document.getElementById("predictionGenre");

        ratingSelect.innerHTML =
            '<option value="">Select Rating</option>';

        genreSelect.innerHTML =
            '<option value="">Select Genre</option>';

        data.ratings.forEach(rating => {
            const option = document.createElement("option");
            option.value = rating;
            option.textContent = rating;
            ratingSelect.appendChild(option);
        });

        data.genres.forEach(genre => {
            const option = document.createElement("option");
            option.value = genre;
            option.textContent = genre;
            genreSelect.appendChild(option);
        });

        const yearInput =
            document.getElementById("predictionYear");

        yearInput.min = data.min_year;
        yearInput.max = data.max_year;
        yearInput.placeholder =
            `Enter Year (${data.min_year}-${data.max_year})`;

    } catch (error) {
        console.error("Prediction options error:", error);

        document.getElementById("predictionResults").innerHTML =
            "<p>Unable to load prediction options. Please refresh the page.</p>";
    }
}


// ==========================================
// 10. MACHINE LEARNING CONTENT PREDICTION
// ==========================================

async function predictContent() {

    const year = document.getElementById("predictionYear").value;
    const rating = document.getElementById("predictionRating").value;
    const genre = document.getElementById("predictionGenre").value;

    const resultsDiv =
        document.getElementById("predictionResults");

    if (!year || !rating || !genre) {
        resultsDiv.innerHTML =
            "<p>Please enter year and select rating and genre.</p>";
        return;
    }

    resultsDiv.innerHTML =
        "<p>Predicting content using Machine Learning...</p>";

    try {
        const response = await fetch("/api/predict-content", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                release_year: year,
                rating: rating,
                genre: genre
            })
        });

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML =
                `<p>${escapeHTML(data.error || "Prediction failed.")}</p>`;
            return;
        }

        resultsDiv.innerHTML = `
            <div class="result-card">
                <h3>Prediction Result</h3>
                <h2>${escapeHTML(data.prediction)}</h2>

                <p><strong>Prediction Confidence:</strong>
                    ${Number(data.confidence).toFixed(2)}%
                </p>

                <p><strong>Model Accuracy:</strong>
                    ${Number(data.accuracy).toFixed(2)}%
                </p>

                <p><strong>Release Year:</strong> ${escapeHTML(year)}</p>
                <p><strong>Rating:</strong> ${escapeHTML(rating)}</p>
                <p><strong>Genre:</strong> ${escapeHTML(genre)}</p>
            </div>
        `;

    } catch (error) {
        resultsDiv.innerHTML =
            "<p>Error predicting content. Please try again.</p>";

        console.error("Prediction error:", error);
    }
}


// ==========================================
// 11. ADVANCED FILTERS
// ==========================================

async function applyFilters() {

    const type = document.getElementById("filterType").value;
    const year = document.getElementById("filterYear").value;
    const rating = document.getElementById("filterRating").value;
    const genre = document.getElementById("filterGenre").value.trim();

    const resultsDiv = document.getElementById("filterResults");
    const params = new URLSearchParams();

    if (type) params.append("type", type);
    if (year) params.append("year", year);
    if (rating) params.append("rating", rating);
    if (genre) params.append("genre", genre);

    resultsDiv.innerHTML = "<p>Applying filters...</p>";

    try {
        const response = await fetch(
            `/api/filter?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML =
                `<p>${escapeHTML(data.error || "Unable to apply filters.")}</p>`;
            return;
        }

        if (!data.length) {
            resultsDiv.innerHTML =
                "<p>No matching titles found.</p>";
            return;
        }

        resultsDiv.innerHTML =
            `<h3>Filtered Results: ${data.length}</h3>`;

        displayTitleCards(data, resultsDiv);

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error applying filters.</p>";
        console.error(error);
    }
}


// ==========================================
// 12. CLEAR FILTERS
// ==========================================

function clearFilters() {

    document.getElementById("filterType").value = "";
    document.getElementById("filterYear").value = "";
    document.getElementById("filterRating").value = "";
    document.getElementById("filterGenre").value = "";
    document.getElementById("filterResults").innerHTML = "";
}


// ==========================================
// 13. DOWNLOAD FILTERED RESULTS AS CSV
// ==========================================

function downloadCSV() {

    const resultsDiv = document.getElementById("filterResults");

    const cards = resultsDiv.querySelectorAll(".poster-card");

    if (!cards.length) {
        alert("Please apply filters before downloading.");
        return;
    }

    const rows = [
        ["Title", "Type", "Release Year", "Rating", "Genre", "Description"]
    ];

    cards.forEach(card => {

        const details = card.querySelector(".poster-details");

        const paragraphs = details.querySelectorAll("p");

        const values = Array.from(paragraphs).map(p =>
            p.textContent.replace(/^[^:]+:\s*/, "").trim()
        );

        rows.push([
            details.querySelector("h3")?.textContent || "",
            ...values.slice(0, 4),
            values[4] || ""
        ]);
    });

    const csvContent = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob([csvContent], {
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
// 14. ENTER KEY SEARCH
// ==========================================

document.getElementById("searchInput").addEventListener(
    "keypress",
    function(event) {
        if (event.key === "Enter") {
            searchNetflix();
        }
    }
);

document.getElementById("recommendInput").addEventListener(
    "keypress",
    function(event) {
        if (event.key === "Enter") {
            getRecommendations();
        }
    }
);


// ==========================================
// 15. LOAD ALL DASHBOARD DATA
// ==========================================

loadNetflixData();

loadPredictionOptions();

createChart(
    "/api/type-data",
    "typeChart",
    "doughnut",
    "Movies vs TV Shows"
);

createChart(
    "/api/genre-data",
    "genreChart",
    "bar",
    "Top 10 Genres",
    true
);

createChart(
    "/api/country-data",
    "countryChart",
    "bar",
    "Top 10 Countries",
    true
);

createChart(
    "/api/year-data",
    "yearChart",
    "line",
    "Titles by Release Year"
);

createChart(
    "/api/rating-data",
    "ratingChart",
    "bar",
    "Netflix Content by Rating",
    true
);

createChart(
    "/api/director-data",
    "directorChart",
    "bar",
    "Titles by Director",
    true
);
