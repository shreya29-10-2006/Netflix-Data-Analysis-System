
import os
import requests


TMDB_API_KEY = os.getenv("TMDB_API_KEY")

IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500"


def get_poster(title, content_type):

    if not TMDB_API_KEY:
        return None

    if content_type == "Movie":
        endpoint = "https://api.themoviedb.org/3/search/movie"
    else:
        endpoint = "https://api.themoviedb.org/3/search/tv"

    try:
        response = requests.get(
            endpoint,
            params={
                "api_key": TMDB_API_KEY,
                "query": title
            },
            timeout=10
        )

        response.raise_for_status()

        results = response.json().get("results", [])

        if not results:
            return None

        poster_path = results[0].get("poster_path")

        if poster_path:
            return IMAGE_BASE_URL + poster_path

        return None

    except requests.RequestException:
        return None
