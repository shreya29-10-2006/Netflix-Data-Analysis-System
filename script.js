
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

        if (!canvas) {
            console.error("Chart canvas not found:", canvasId);
            return;
        }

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
                        "#E50914",
                        "#B20710",
                        "#831010",
                        "#F5A623",
                        "#E85D75",
                        "#6C3483",
                        "#2874A6",
                        "#148F77",
                        "#D35400",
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
// 3. SEARCH NETFLIX TITLES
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

        if (!data.length) {
            resultsDiv.innerHTML = "<p>No titles found.</p>";
            return;
        }

        resultsDiv.innerHTML = data.map(item => `
            <div class="result-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p><strong>Type:</strong> ${escapeHTML(item.type)}</p>
                <p><strong>Release Year:</strong> ${escapeHTML(item.release_year)}</p>
                <p><strong>Rating:</strong> ${escapeHTML(item.rating)}</p>
                <p><strong>Genre:</strong> ${escapeHTML(item.listed_in)}</p>
                <p>${escapeHTML(item.description)}</p>
            </div>
        `).join("");

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error searching titles.</p>";
        console.error(error);
    }
}


// ==========================================
// 4. MACHINE LEARNING RECOMMENDATIONS
// ==========================================

async function getRecommendations() {

    const title = document.getElementById("recommendInput").value.trim();
    const resultsDiv = document.getElementById("recommendResults");

    if (!title) {
        resultsDiv.innerHTML = "<p>Please enter a movie or TV show name.</p>";
        return;
    }

    resultsDiv.innerHTML = "<p>Finding similar titles...</p>";

    try {
        const response = await fetch(
            `/api/recommend?title=${encodeURIComponent(title)}`
        );

        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML = `<p>${escapeHTML(data.error || "No recommendations found.")}</p>`;
            return;
        }

        if (!data.length) {
            resultsDiv.innerHTML = "<p>No recommendations found.</p>";
            return;
        }

        resultsDiv.innerHTML = data.map(item => `
            <div class="result-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p><strong>Type:</strong> ${escapeHTML(item.type)}</p>
                <p><strong>Genre:</strong> ${escapeHTML(item.genre)}</p>
                <p><strong>Rating:</strong> ${escapeHTML(item.rating)}</p>
                <p><strong>Similarity:</strong>
                    ${Number(item.similarity * 100).toFixed(1)}%
                </p>
            </div>
        `).join("");

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error loading recommendations.</p>";
        console.error(error);
    }
}


// ==========================================
// 5. GENRE-BASED RECOMMENDATIONS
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
            resultsDiv.innerHTML = `<p>${escapeHTML(data.error || "No titles found.")}</p>`;
            return;
        }

        resultsDiv.innerHTML = data.map(item => `
            <div class="result-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p><strong>Type:</strong> ${escapeHTML(item.type)}</p>
                <p><strong>Year:</strong> ${escapeHTML(item.release_year)}</p>
                <p><strong>Rating:</strong> ${escapeHTML(item.rating)}</p>
                <p><strong>Genre:</strong> ${escapeHTML(item.listed_in)}</p>
                <p>${escapeHTML(item.description)}</p>
            </div>
        `).join("");

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error loading genre recommendations.</p>";
        console.error(error);
    }
}


// ==========================================
// 6. ADVANCED FILTERS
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
        const response = await fetch(`/api/filter?${params.toString()}`);
        const data = await response.json();

        if (!response.ok) {
            resultsDiv.innerHTML = `<p>${escapeHTML(data.error || "Unable to apply filters.")}</p>`;
            return;
        }

        if (!data.length) {
            resultsDiv.innerHTML = "<p>No matching titles found.</p>";
            return;
        }

        resultsDiv.innerHTML = `
            <h3>Filtered Results: ${data.length}</h3>
            ${data.map(item => `
                <div class="result-card">
                    <h3>${escapeHTML(item.title)}</h3>
                    <p><strong>Type:</strong> ${escapeHTML(item.type)}</p>
                    <p><strong>Year:</strong> ${escapeHTML(item.release_year)}</p>
                    <p><strong>Rating:</strong> ${escapeHTML(item.rating)}</p>
                    <p><strong>Genre:</strong> ${escapeHTML(item.listed_in)}</p>
                    <p>${escapeHTML(item.description)}</p>
                </div>
            `).join("")}
        `;

    } catch (error) {
        resultsDiv.innerHTML = "<p>Error applying filters.</p>";
        console.error(error);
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
// 8. DOWNLOAD FILTERED RESULTS AS CSV
// ==========================================

function downloadCSV() {

    const cards = document.querySelectorAll(
        "#filterResults .result-card"
    );

    if (!cards.length) {
        alert("Please apply filters before downloading.");
        return;
    }

    const rows = [
        ["Title", "Type", "Release Year", "Rating", "Genre", "Description"]
    ];

    cards.forEach(card => {

        const paragraphs = card.querySelectorAll("p");

        const values = Array.from(paragraphs).map(p => {
            return p.textContent.replace(/^[^:]+:\s*/, "").trim();
        });

        rows.push([
            card.querySelector("h3")?.textContent || "",
            ...values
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

    link.href = URL.createObjectURL(blob);
    link.download = "Netflix_Filtered_Titles.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(link.href);
}


// ==========================================
// 9. SAFE HTML TEXT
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
// 10. ENTER KEY SEARCH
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
// 11. LOAD ALL DASHBOARD DATA
// ==========================================

loadNetflixData();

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

