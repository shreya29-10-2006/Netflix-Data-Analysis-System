
from flask import Flask, jsonify, send_from_directory, request
import pandas as pd
import os

from recommender import NetflixRecommender
from content_predictor import NetflixContentPredictor
from tmdb import get_poster

app = Flask(__name__)

# ==========================================
# 1. PROJECT PATHS
# ==========================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

if os.path.exists(os.path.join(BASE_DIR, "netflix_titles.csv")):
    DATASET_PATH = os.path.join(BASE_DIR, "netflix_titles.csv")
    FRONTEND_DIR = BASE_DIR
else:
    DATASET_PATH = os.path.join(
        BASE_DIR, "..", "dataset", "netflix_titles.csv"
    )
    FRONTEND_DIR = os.path.abspath(
        os.path.join(BASE_DIR, "..", "frontend")
    )

# ==========================================
# 2. LOAD DATASET AND ML MODELS
# ==========================================

df = pd.read_csv(DATASET_PATH)

recommender = NetflixRecommender(df)
predictor = NetflixContentPredictor(df)

# ==========================================
# 3. FRONTEND ROUTES
# ==========================================

@app.route("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:filename>")
def frontend_files(filename):
    return send_from_directory(FRONTEND_DIR, filename)

# ==========================================
# 4. DASHBOARD SUMMARY
# ==========================================

@app.route("/api/summary")
def summary():
    return jsonify({
        "total_titles": int(len(df)),
        "total_movies": int((df["type"] == "Movie").sum()),
        "total_tv_shows": int((df["type"] == "TV Show").sum()),
        "total_countries": int(df["country"].nunique())
    })

# ==========================================
# 5. MOVIE AND TV SHOW DATA
# ==========================================

@app.route("/api/type-data")
def type_data():
    counts = df["type"].value_counts()

    return jsonify({
        "labels": counts.index.tolist(),
        "values": counts.values.tolist()
    })


def get_top_values(column, limit=10):
    values = (
        df[column]
        .dropna()
        .str.split(",")
        .explode()
        .str.strip()
    )

    counts = values[values != ""].value_counts().head(limit)

    return {
        "labels": counts.index.tolist(),
        "values": counts.values.tolist()
    }


@app.route("/api/genre-data")
def genre_data():
    return jsonify(get_top_values("listed_in"))


@app.route("/api/country-data")
def country_data():
    return jsonify(get_top_values("country"))


@app.route("/api/year-data")
def year_data():
    years = df["release_year"].dropna().value_counts().sort_index()

    return jsonify({
        "labels": years.index.astype(int).astype(str).tolist(),
        "values": years.values.tolist()
    })

# ==========================================
# 6. SEARCH NETFLIX TITLES
# ==========================================

@app.route("/api/search")
def search_titles():
    query = request.args.get("q", "").strip()

    if not query:
        return jsonify([])

    results = df[
        df["title"].str.contains(
            query,
            case=False,
            na=False,
            regex=False
        )
    ].head(20)

    columns = [
        "show_id",
        "title",
        "type",
        "release_year",
        "rating",
        "listed_in",
        "description"
    ]

    return jsonify(
        results[columns].fillna("").to_dict(orient="records")
    )

# ==========================================
# 7. ML-BASED RECOMMENDATIONS
# ==========================================

@app.route("/api/recommend")
def recommend_titles():
    title = request.args.get("title", "").strip()

    if not title:
        return jsonify({
            "error": "Please enter a movie or TV show name"
        }), 400

    recommendations = recommender.recommend(title)

    if not recommendations:
        return jsonify({
            "error": "Title not found. Please try another title."
        }), 404

    return jsonify(recommendations)

# ==========================================
# 8. GENRE-BASED RECOMMENDATIONS
# ==========================================

@app.route("/api/genre-recommend")
def genre_recommend():
    genre = request.args.get("genre", "").strip()

    if not genre:
        return jsonify({
            "error": "Please enter a genre"
        }), 400

    results = df[
        df["listed_in"].str.contains(
            genre,
            case=False,
            na=False,
            regex=False
        )
    ].head(20)

    if results.empty:
        return jsonify({
            "error": "No titles found for this genre."
        }), 404

    columns = [
        "title",
        "type",
        "release_year",
        "rating",
        "listed_in",
        "description"
    ]

    return jsonify(
        results[columns].fillna("").to_dict(orient="records")
    )

# ==========================================
# 9. ADVANCED FILTERS
# ==========================================

@app.route("/api/filter")
def filter_titles():
    content_type = request.args.get("type", "").strip()
    year = request.args.get("year", "").strip()
    rating = request.args.get("rating", "").strip()
    genre = request.args.get("genre", "").strip()

    results = df.copy()

    if content_type:
        results = results[
            results["type"].str.lower() == content_type.lower()
        ]

    if year:
        try:
            results = results[
                results["release_year"] == int(year)
            ]
        except ValueError:
            return jsonify({
                "error": "Invalid release year"
            }), 400

    if rating:
        results = results[
            results["rating"].str.lower() == rating.lower()
        ]

    if genre:
        results = results[
            results["listed_in"].str.contains(
                genre,
                case=False,
                na=False,
                regex=False
            )
        ]

    columns = [
        "title",
        "type",
        "release_year",
        "rating",
        "listed_in",
        "description"
    ]

    return jsonify(
        results[columns].fillna("").head(50).to_dict(orient="records")
    )

# ==========================================
# 10. RATING ANALYSIS
# ==========================================

@app.route("/api/rating-data")
def rating_data():
    ratings = df["rating"].dropna().value_counts().head(10)

    return jsonify({
        "labels": ratings.index.tolist(),
        "values": ratings.values.tolist()
    })

# ==========================================
# 11. DIRECTOR ANALYSIS
# ==========================================

@app.route("/api/director-data")
def director_data():
    directors = (
        df["director"]
        .dropna()
        .str.split(",")
        .explode()
        .str.strip()
    )

    counts = directors[directors != ""].value_counts().head(10)

    return jsonify({
        "labels": counts.index.tolist(),
        "values": counts.values.tolist()
    })

# ==========================================
# 12. ML CONTENT PREDICTION OPTIONS
# ==========================================

@app.route("/api/prediction-options")
def prediction_options():
    ratings = sorted(
        df["rating"].dropna().astype(str).unique().tolist()
    )

    genres = (
        df["listed_in"]
        .dropna()
        .str.split(",")
        .explode()
        .str.strip()
        .dropna()
        .unique()
        .tolist()
    )

    genres = sorted([
        genre for genre in genres if genre
    ])

    return jsonify({
        "ratings": ratings,
        "genres": genres,
        "min_year": int(df["release_year"].min()),
        "max_year": int(df["release_year"].max())
    })

# ==========================================
# 13. ML CONTENT PREDICTION
# ==========================================

@app.route("/api/predict-content", methods=["POST"])
def predict_content():
    data = request.get_json(silent=True) or {}

    try:
        release_year = int(data.get("release_year"))
        rating = str(data.get("rating", "")).strip()
        genre = str(data.get("genre", "")).strip()

        if not rating or not genre:
            return jsonify({
                "error": "Please select rating and genre."
            }), 400

        result = predictor.predict(
            release_year,
            rating,
            genre
        )

        return jsonify(result)

    except (ValueError, TypeError):
        return jsonify({
            "error": "Please enter valid prediction details."
        }), 400

# ==========================================
# 14. TMDB MOVIE AND TV SHOW POSTERS
# ==========================================

@app.route("/api/poster")
def movie_poster():
    title = request.args.get("title", "").strip()
    content_type = request.args.get("type", "Movie").strip()

    if not title:
        return jsonify({
            "error": "Title is required"
        }), 400

    if content_type not in ["Movie", "TV Show"]:
        return jsonify({
            "error": "Invalid content type"
        }), 400

    poster = get_poster(title, content_type)

    return jsonify({
        "title": title,
        "poster": poster
    })

# ==========================================
# 15. RUN APPLICATION
# ==========================================

if __name__ == "__main__":
    app.run(debug=True)
